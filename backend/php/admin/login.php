<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$body = readJsonBody();
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');

if ($password === '') {
    jsonError('Admin password is required.', 400);
}

$rateKey = 'admin|' . ($email !== '' ? $email : 'panel');
checkLoginRateLimit($rateKey);

$pdo = Database::connection();
if ($email !== '') {
    $stmt = $pdo->prepare('SELECT id, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
} else {
    $stmt = $pdo->query("SELECT id, password_hash, role, is_active FROM users WHERE UPPER(role) = 'ADMIN' ORDER BY id ASC LIMIT 1");
}
$row = $stmt->fetch();

if (!$row || empty($row['password_hash']) || !password_verify($password, (string)$row['password_hash'])) {
    recordFailedLogin($rateKey);
    jsonError('Invalid administrator credentials.', 401);
}

if (strtoupper((string)$row['role']) !== 'ADMIN') {
    recordFailedLogin($rateKey);
    jsonError('Access denied: administrator role required.', 403);
}

if ((int)$row['is_active'] !== 1) {
    jsonError('Administrator account is inactive.', 403);
}

clearLoginRateLimit($rateKey);
$token = issueSessionForUser((int)$row['id']);
$user = fetchSanitizedUser((int)$row['id']);

jsonSuccess(['token' => $token, 'user' => $user], 'Administrator authenticated.');
