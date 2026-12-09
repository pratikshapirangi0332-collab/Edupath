<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

$body = readJsonBody();
$name = trim((string)($body['name'] ?? ''));
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');
$confirmPassword = (string)($body['confirmPassword'] ?? $password);
$college = trim((string)($body['college'] ?? ''));
$usn = strtoupper(trim((string)($body['usn'] ?? '')));
$branch = trim((string)($body['branch'] ?? ''));
$semester = (int)($body['semester'] ?? 1);
$graduationYear = (int)($body['graduationYear'] ?? ((int)date('Y') + 1));
$phone = trim((string)($body['phone'] ?? ''));

if ($name === '' || $email === '' || $password === '' || $college === '' || $usn === '' || $branch === '') {
    jsonError('All required registration fields must be filled.', 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonError('Please provide a valid Gmail or email address.', 400);
}
if (strlen($password) < 8 || !preg_match('/[A-Z]/', $password) || !preg_match('/[0-9]/', $password)) {
    jsonError('Password must be at least 8 characters and include at least 1 uppercase letter and 1 number.', 400);
}
if ($password !== $confirmPassword) {
    jsonError('Passwords do not match.', 400);
}
if ($semester < 1 || $semester > 8) {
    jsonError('Semester must be between 1 and 8.', 400);
}

$pdo = Database::connection();

$dupEmail = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$dupEmail->execute([$email]);
if ($dupEmail->fetch()) {
    jsonError('An account with this email already exists.', 409);
}

$dupUsn = $pdo->prepare('SELECT user_id FROM student_profiles WHERE usn = ? LIMIT 1');
$dupUsn->execute([$usn]);
if ($dupUsn->fetch()) {
    jsonError('An account with this USN already exists.', 409);
}

$passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
$otp = (string)random_int(100000, 999999);
$otpHash = password_hash($otp, PASSWORD_BCRYPT, ['cost' => 10]);
$expiresAt = gmdate('Y-m-d H:i:s', time() + 15 * 60);

$pdo->beginTransaction();
try {
    // Always enforce STUDENT role server-side
    $stmtUser = $pdo->prepare("INSERT INTO users (name, email, password_hash, auth_provider, role) VALUES (?, ?, ?, 'email', 'STUDENT')");
    $stmtUser->execute([$name, $email, $passwordHash]);
    $userId = (int)$pdo->lastInsertId();

    $stmtProf = $pdo->prepare("INSERT INTO student_profiles (user_id, usn, college, branch, semester, graduation_year, phone, skills_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtProf->execute([$userId, $usn, $college, $branch, $semester, $graduationYear, $phone, json_encode([])]);

    $stmtEv = $pdo->prepare("INSERT INTO email_verifications (user_id, otp_hash, expires_at) VALUES (?, ?, ?)");
    $stmtEv->execute([$userId, $otpHash, $expiresAt]);

    $pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'security')")
        ->execute([$userId, 'Welcome to EduPath', 'Your student account was created. Please verify your email address.']);

    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    jsonError('Could not complete registration. Please try again.', 500);
}

$mailResult = Mailer::send(
    $email,
    $name,
    'Verify your EduPath account',
    "<p>Hi {$name},</p><p>Your EduPath verification OTP is: <strong>{$otp}</strong></p><p>This code expires in 15 minutes.</p>"
);

$token = issueSessionForUser($userId);
$user = fetchSanitizedUser($userId);

$responsePayload = [
    'token' => $token,
    'user' => $user,
    'requiresVerification' => true,
    'verificationEmailSent' => $mailResult['sent'],
    'smtpConfigured' => $mailResult['configured'],
];

if (!$mailResult['configured'] && env('APP_ENV', 'development') === 'development') {
    $responsePayload['devVerificationNotice'] = 'SMTP is not configured in backend/php/.env. Use this development OTP to test verification: ' . $otp;
}

jsonSuccess(
    $responsePayload,
    $mailResult['sent']
        ? 'Account created! A verification OTP has been sent to your email.'
        : 'Account created! Verify your email to unlock full verification badge.',
    201
);
