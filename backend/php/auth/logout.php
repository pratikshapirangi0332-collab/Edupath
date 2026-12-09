<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$token = extractBearerOrCookieToken();
if ($token) {
    $pdo = Database::connection();
    $tokenHash = hash('sha256', $token);
    $pdo->prepare('UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = ?')->execute([$tokenHash]);
}

setcookie('edupath_session', '', [
    'expires' => time() - 3600,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
]);

jsonSuccess(null, 'Signed out.');
