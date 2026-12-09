<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

function applySecurityHeaders(): void
{
    $allowedOrigin = env('FRONTEND_ORIGIN', 'http://localhost:5173');
    $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedList = array_filter(array_map('trim', explode(',', $allowedOrigin)));
    $allowedList[] = 'http://localhost:5173';
    $allowedList[] = 'http://localhost:5174';
    $allowedList[] = 'http://localhost:3000';

    if ($requestOrigin !== '' && in_array($requestOrigin, $allowedList, true)) {
        header("Access-Control-Allow-Origin: {$requestOrigin}");
        header('Vary: Origin');
    } else {
        header('Access-Control-Allow-Origin: ' . ($allowedList[0] ?? 'http://localhost:5173'));
    }

    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Content-Type: application/json; charset=utf-8');
}

function jsonResponse(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonSuccess(mixed $data = null, string $message = '', int $status = 200): never
{
    $payload = ['success' => true, 'data' => $data];
    if ($message !== '') {
        $payload['message'] = $message;
    }
    jsonResponse($status, $payload);
}

function jsonError(string $message, int $status = 400, array $extra = []): never
{
    jsonResponse($status, array_merge(['success' => false, 'message' => $message], $extra));
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST ?: [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function extractBearerOrCookieToken(): ?string
{
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (is_string($auth) && str_starts_with($auth, 'Bearer ')) {
        return trim(substr($auth, 7));
    }
    if (!empty($_COOKIE['edupath_session'])) {
        return trim((string)$_COOKIE['edupath_session']);
    }
    return null;
}

function issueSessionForUser(int $userId): string
{
    $pdo = Database::connection();
    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $expiresAt = gmdate('Y-m-d H:i:s', time() + 60 * 60 * 24 * 7);
    $ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250);
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');

    $stmt = $pdo->prepare('INSERT INTO auth_sessions (user_id, token_hash, user_agent, ip_address, expires_at) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$userId, $tokenHash, $ua, $ip, $expiresAt]);

    $secure = env('SESSION_COOKIE_SECURE', 'false') === 'true';
    setcookie('edupath_session', $rawToken, [
        'expires' => time() + 60 * 60 * 24 * 7,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $secure,
    ]);

    return $rawToken;
}

function fetchSanitizedUser(int $userId): ?array
{
    $pdo = Database::connection();
    $stmt = $pdo->prepare("
        SELECT u.id, u.name, u.email, u.auth_provider, u.role, u.email_verified_at, u.profile_photo, u.created_at, u.updated_at,
               p.usn, p.college, p.branch, p.semester, p.graduation_year, p.phone, p.bio, p.skills_json,
               p.theme_preference, p.notify_email, p.notify_in_app, p.learning_streak, p.total_points
        FROM users u
        LEFT JOIN student_profiles p ON p.user_id = u.id
        WHERE u.id = ? AND u.is_active = 1
        LIMIT 1
    ");
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }

    $skills = [];
    if (!empty($row['skills_json'])) {
        $decoded = json_decode((string)$row['skills_json'], true);
        if (is_array($decoded)) {
            $skills = $decoded;
        }
    }

    return [
        '_id' => (string)$row['id'],
        'id' => (int)$row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'authProvider' => $row['auth_provider'],
        'role' => strtolower($row['role']),
        'emailVerified' => $row['email_verified_at'] !== null,
        'emailVerifiedAt' => $row['email_verified_at'],
        'profilePhoto' => $row['profile_photo'] ?? '',
        'usn' => $row['usn'] ?? '',
        'college' => $row['college'] ?? '',
        'branch' => $row['branch'] ?? 'CSE',
        'semester' => (int)($row['semester'] ?? 1),
        'graduationYear' => (int)($row['graduation_year'] ?? 2027),
        'phone' => $row['phone'] ?? '',
        'bio' => $row['bio'] ?? '',
        'skills' => $skills,
        'themePreference' => $row['theme_preference'] ?? 'dark',
        'learningStreak' => (int)($row['learning_streak'] ?? 1),
        'totalPoints' => (int)($row['total_points'] ?? 0),
        'createdAt' => $row['created_at'],
        'updatedAt' => $row['updated_at'],
    ];
}

function requireAuth(): array
{
    $token = extractBearerOrCookieToken();
    if (!$token) {
        jsonError('Authentication required. Please sign in.', 401);
    }

    $pdo = Database::connection();
    $tokenHash = hash('sha256', $token);
    $stmt = $pdo->prepare('SELECT user_id, expires_at, revoked_at FROM auth_sessions WHERE token_hash = ? LIMIT 1');
    $stmt->execute([$tokenHash]);
    $session = $stmt->fetch();

    if (!$session || $session['revoked_at'] !== null || strtotime((string)$session['expires_at']) < time()) {
        jsonError('Invalid or expired session. Please sign in again.', 401);
    }

    $user = fetchSanitizedUser((int)$session['user_id']);
    if (!$user) {
        jsonError('Account not found or inactive.', 401);
    }
    return $user;
}

function requireRole(string $requiredRole): array
{
    $user = requireAuth();
    if (strtoupper($user['role']) !== strtoupper($requiredRole)) {
        jsonError('Forbidden: insufficient privileges.', 403);
    }
    return $user;
}

function checkLoginRateLimit(string $identifier): void
{
    $pdo = Database::connection();
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', strtolower(trim($identifier)) . '|' . $ip);

    $stmt = $pdo->prepare('SELECT attempts, locked_until FROM login_rate_limits WHERE rate_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    if ($row && !empty($row['locked_until']) && strtotime((string)$row['locked_until']) > time()) {
        jsonError('Too many failed login attempts. Please wait 15 minutes before trying again.', 429);
    }
}

function recordFailedLogin(string $identifier): void
{
    $pdo = Database::connection();
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', strtolower(trim($identifier)) . '|' . $ip);

    $stmt = $pdo->prepare('SELECT attempts FROM login_rate_limits WHERE rate_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    $attempts = $row ? ((int)$row['attempts'] + 1) : 1;
    $lockedUntil = $attempts >= 5 ? gmdate('Y-m-d H:i:s', time() + 15 * 60) : null;

    if ($row) {
        $pdo->prepare('UPDATE login_rate_limits SET attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP WHERE rate_key = ?')
            ->execute([$attempts, $lockedUntil, $key]);
    } else {
        $pdo->prepare('INSERT INTO login_rate_limits (rate_key, attempts, locked_until) VALUES (?, ?, ?)')
            ->execute([$key, $attempts, $lockedUntil]);
    }
}

function clearLoginRateLimit(string $identifier): void
{
    $pdo = Database::connection();
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', strtolower(trim($identifier)) . '|' . $ip);
    $pdo->prepare('DELETE FROM login_rate_limits WHERE rate_key = ?')->execute([$key]);
}
