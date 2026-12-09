<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$body = readJsonBody();
$token = trim((string)($body['token'] ?? ''));
$newPassword = (string)($body['password'] ?? '');

if ($token === '' || $newPassword === '') {
    jsonError('Reset token and new password are required.', 400);
}
if (strlen($newPassword) < 8 || !preg_match('/[A-Z]/', $newPassword) || !preg_match('/[0-9]/', $newPassword)) {
    jsonError('Password must be at least 8 characters with 1 uppercase letter and 1 number.', 400);
}

$pdo = Database::connection();
$tokenHash = hash('sha256', $token);
$stmt = $pdo->prepare('SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ? LIMIT 1');
$stmt->execute([$tokenHash]);
$reset = $stmt->fetch();

if (!$reset || $reset['used_at'] !== null || strtotime((string)$reset['expires_at']) < time()) {
    jsonError('Invalid or expired password reset token.', 400);
}

$newHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
$userId = (int)$reset['user_id'];

$pdo->beginTransaction();
try {
    $pdo->prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$newHash, $userId]);
    $pdo->prepare('UPDATE password_resets SET used_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([(int)$reset['id']]);
    $pdo->prepare('UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL')->execute([$userId]);
    $pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Password changed', 'Your EduPath password was reset and active sessions were signed out.', 'security')")
        ->execute([$userId]);
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    jsonError('Failed to reset password.', 500);
}

jsonSuccess(null, 'Password updated successfully. Please sign in.');
