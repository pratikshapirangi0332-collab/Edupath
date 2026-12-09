<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

$body = readJsonBody();
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');

if ($email === '' || $password === '') {
    jsonError('Email and password are required.', 400);
}

checkLoginRateLimit($email);

$pdo = Database::connection();
$stmt = $pdo->prepare('SELECT id, password_hash, role, email_verified_at, is_active FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$row = $stmt->fetch();

if (!$row || empty($row['password_hash']) || !password_verify($password, (string)$row['password_hash'])) {
    recordFailedLogin($email);
    jsonError('Invalid email or password.', 401);
}

if ((int)$row['is_active'] !== 1) {
    jsonError('This account has been deactivated.', 403);
}

if (Mailer::isConfigured() && $row['email_verified_at'] === null && strtoupper((string)$row['role']) !== 'ADMIN') {
    jsonError('Please verify your email address before signing in. Check your inbox for the verification OTP.', 403);
}

clearLoginRateLimit($email);
if (Database::driver() === 'sqlite') {
    $cols = $pdo->query('PRAGMA table_info(users)')->fetchAll(PDO::FETCH_COLUMN, 1);
    if (!in_array('last_login_at', $cols, true)) {
        $pdo->exec('ALTER TABLE users ADD COLUMN last_login_at TEXT NULL');
    }
}
$pdo->prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([(int)$row['id']]);
$token = issueSessionForUser((int)$row['id']);
$user = fetchSanitizedUser((int)$row['id']);
$mailResult = Mailer::sendLoginNotification((string)$user['email'], (string)$user['name'], 'Email & Password');

jsonSuccess([
    'token' => $token,
    'user' => $user,
    'loginNotificationSent' => (bool)($mailResult['sent'] ?? false),
], 'Signed in successfully.');
