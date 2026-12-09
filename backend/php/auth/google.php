<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

$googleClientId = env('GOOGLE_CLIENT_ID');
if ($googleClientId === '') {
    jsonError('Google OAuth is not configured on the backend. Set GOOGLE_CLIENT_ID in backend/php/.env.', 503);
}

$body = readJsonBody();
$idToken = trim((string)($body['idToken'] ?? $body['credential'] ?? ''));
if ($idToken === '') {
    jsonError('Missing Google identity token.', 400);
}

// Verify Google ID token securely via Google's official tokeninfo endpoint
$ch = curl_init('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($idToken));
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_SSL_VERIFYPEER => true,
]);
$raw = curl_exec($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($raw === false || $httpCode !== 200) {
    jsonError('Failed to validate Google identity token.', 401);
}

$claims = json_decode($raw, true);
if (!is_array($claims)) {
    jsonError('Invalid response from Google OAuth verification.', 401);
}

if (($claims['aud'] ?? '') !== $googleClientId) {
    jsonError('Google token audience mismatch.', 401);
}

$emailVerified = ($claims['email_verified'] ?? '') === 'true' || ($claims['email_verified'] ?? false) === true;
if (!$emailVerified || empty($claims['email']) || empty($claims['sub'])) {
    jsonError('Google account email is not verified.', 401);
}

$email = strtolower(trim((string)$claims['email']));
$googleSub = (string)$claims['sub'];
$name = trim((string)($claims['name'] ?? explode('@', $email)[0]));
$picture = trim((string)($claims['picture'] ?? ''));

$pdo = Database::connection();
$stmt = $pdo->prepare('SELECT id, google_sub, auth_provider, is_active FROM users WHERE google_sub = ? OR email = ? LIMIT 1');
$stmt->execute([$googleSub, $email]);
$existing = $stmt->fetch();

if ($existing) {
    if ((int)$existing['is_active'] !== 1) {
        jsonError('This account has been deactivated.', 403);
    }
    $userId = (int)$existing['id'];
    $newProvider = $existing['auth_provider'] === 'email' ? 'both' : 'google';
    $pdo->prepare("UPDATE users SET google_sub = COALESCE(google_sub, ?), auth_provider = ?, profile_photo = CASE WHEN COALESCE(profile_photo, '') = '' THEN ? ELSE profile_photo END, email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP) WHERE id = ?")
        ->execute([$googleSub, $newProvider, $picture, $userId]);
} else {
    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO users (name, email, google_sub, auth_provider, role, email_verified_at, profile_photo) VALUES (?, ?, ?, 'google', 'STUDENT', CURRENT_TIMESTAMP, ?)")
            ->execute([$name, $email, $googleSub, $picture]);
        $userId = (int)$pdo->lastInsertId();

        $placeholderUsn = 'GOOG' . str_pad((string)$userId, 6, '0', STR_PAD_LEFT);
        $pdo->prepare("INSERT INTO student_profiles (user_id, usn, college, branch, semester, graduation_year, skills_json) VALUES (?, ?, ?, ?, ?, ?, ?)")
            ->execute([$userId, $placeholderUsn, 'Update your college in Settings', 'CSE', 1, (int)date('Y') + 3, json_encode([])]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        jsonError('Could not create Google-linked student account.', 500);
    }
}

$token = issueSessionForUser($userId);
$user = fetchSanitizedUser($userId);
$mailResult = Mailer::sendLoginNotification((string)$user['email'], (string)$user['name'], 'Google Sign-In');

jsonSuccess([
    'token' => $token,
    'user' => $user,
    'loginNotificationSent' => (bool)($mailResult['sent'] ?? false),
], 'Authenticated with Google.');
