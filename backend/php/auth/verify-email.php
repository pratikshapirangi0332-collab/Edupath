<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

$body = readJsonBody();
$action = (string)($body['action'] ?? 'verify');
$email = strtolower(trim((string)($body['email'] ?? '')));
$otp = trim((string)($body['otp'] ?? ''));

$pdo = Database::connection();

if ($action === 'resend') {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonError('Valid email is required.', 400);
    }
    if (!Mailer::isConfigured()) {
        jsonError('Email verification delivery is not configured yet. Set SMTP credentials in backend/php/.env.', 503);
    }

    $stmt = $pdo->prepare('SELECT id, name, email_verified_at FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $userRow = $stmt->fetch();

    if ($userRow && $userRow['email_verified_at'] === null) {
        $newOtp = (string)random_int(100000, 999999);
        $otpHash = password_hash($newOtp, PASSWORD_BCRYPT, ['cost' => 10]);
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 15 * 60);

        $pdo->prepare('INSERT INTO email_verifications (user_id, otp_hash, expires_at) VALUES (?, ?, ?)')
            ->execute([(int)$userRow['id'], $otpHash, $expiresAt]);

        Mailer::send(
            $email,
            (string)$userRow['name'],
            'Your new EduPath verification OTP',
            "<p>Your EduPath verification OTP is: <strong>{$newOtp}</strong> (valid 15 minutes).</p>"
        );
    }

    // Neutral response prevents email enumeration
    jsonSuccess(
        ['verificationEmailSent' => true, 'smtpConfigured' => true],
        'If an unverified account matches that email, a verification OTP has been sent.'
    );
}

if ($email === '' || $otp === '') {
    jsonError('Email and 6-digit OTP are required.', 400);
}

$stmt = $pdo->prepare('SELECT id, email_verified_at FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$userRow = $stmt->fetch();
if (!$userRow) {
    jsonError('Invalid or expired verification OTP.', 400);
}
if ($userRow['email_verified_at'] !== null) {
    $token = issueSessionForUser((int)$userRow['id']);
    jsonSuccess(['token' => $token, 'user' => fetchSanitizedUser((int)$userRow['id'])], 'Email already verified.');
}

$evStmt = $pdo->prepare('SELECT id, otp_hash, expires_at FROM email_verifications WHERE user_id = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1');
$evStmt->execute([(int)$userRow['id']]);
$ev = $evStmt->fetch();

if (!$ev || strtotime((string)$ev['expires_at']) < time() || !password_verify($otp, (string)$ev['otp_hash'])) {
    jsonError('Invalid or expired verification OTP.', 400);
}

$pdo->prepare('UPDATE email_verifications SET used_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([(int)$ev['id']]);
$pdo->prepare('UPDATE users SET email_verified_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([(int)$userRow['id']]);
$pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Email verification successful', 'Your email address has been verified.', 'success')")
    ->execute([(int)$userRow['id']]);

$token = issueSessionForUser((int)$userRow['id']);
jsonSuccess(
    ['token' => $token, 'user' => fetchSanitizedUser((int)$userRow['id'])],
    'Email verified successfully!'
);
