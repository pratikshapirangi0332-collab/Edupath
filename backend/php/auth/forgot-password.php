<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

$body = readJsonBody();
$email = strtolower(trim((string)($body['email'] ?? '')));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonError('Please enter a valid email address.', 400);
}

if (!Mailer::isConfigured()) {
    jsonError('Password reset email delivery is not configured yet. Configure SMTP settings in backend/php/.env.', 503);
}

$pdo = Database::connection();
$stmt = $pdo->prepare('SELECT id, name FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$userRow = $stmt->fetch();

if ($userRow) {
    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $expiresAt = gmdate('Y-m-d H:i:s', time() + 30 * 60);

    $pdo->prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
        ->execute([(int)$userRow['id'], $tokenHash, $expiresAt]);

    $origin = explode(',', env('FRONTEND_ORIGIN', 'http://localhost:5173'))[0];
    $resetUrl = rtrim($origin, '/') . '/reset-password?token=' . urlencode($rawToken);
    $safeName = htmlspecialchars((string)$userRow['name'], ENT_QUOTES, 'UTF-8');

    Mailer::send(
        $email,
        (string)$userRow['name'],
        'Reset your EduPath password',
        "<p>Hi {$safeName},</p><p>Click the link below to reset your EduPath password (valid 30 minutes):</p><p><a href=\"{$resetUrl}\">{$resetUrl}</a></p>"
    );
}

// Always return identical neutral response to prevent email enumeration
jsonSuccess(
    ['smtpConfigured' => true],
    'If an account matches that email, password reset instructions have been sent.'
);
