<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$userId = (int)$user['id'];
$pdo = Database::connection();

if ($uri === '/api/notifications' && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT id, title, message, type, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30');
    $stmt->execute([$userId]);
    jsonSuccess($stmt->fetchAll());
}

if ($uri === '/api/notifications/read' && $method === 'POST') {
    $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?')->execute([$userId]);
    jsonSuccess(null, 'Notifications marked as read.');
}

if ($uri === '/api/users/change-password' && $method === 'POST') {
    $body = readJsonBody();
    $currentPassword = (string)($body['currentPassword'] ?? '');
    $newPassword = (string)($body['newPassword'] ?? '');

    if ($currentPassword === '' || $newPassword === '') {
        jsonError('Current and new passwords are required.', 400);
    }
    if (strlen($newPassword) < 8 || !preg_match('/[A-Z]/', $newPassword) || !preg_match('/[0-9]/', $newPassword)) {
        jsonError('New password must be at least 8 characters with 1 uppercase letter and 1 number.', 400);
    }

    $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row || empty($row['password_hash']) || !password_verify($currentPassword, (string)$row['password_hash'])) {
        jsonError('Current password is incorrect.', 401);
    }

    $newHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
    $pdo->prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$newHash, $userId]);
    $pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Security Alert: Password Updated', 'Your EduPath password was changed.', 'security')")
        ->execute([$userId]);

    jsonSuccess(null, 'Password changed successfully.');
}

if ($uri === '/api/users/theme' && $method === 'PUT') {
    $body = readJsonBody();
    $theme = ($body['theme'] ?? '') === 'light' ? 'light' : 'dark';
    $pdo->prepare('UPDATE student_profiles SET theme_preference = ? WHERE user_id = ?')->execute([$theme, $userId]);
    jsonSuccess(['theme' => $theme], 'Theme preference saved.');
}

if ($uri === '/api/users/profile' && $method === 'PUT') {
    $body = readJsonBody();
    $name = isset($body['name']) ? trim((string)$body['name']) : null;
    if ($name !== null && strlen($name) >= 2) {
        $pdo->prepare('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$name, $userId]);
    }

    $usn = isset($body['usn']) ? strtoupper(trim((string)$body['usn'])) : null;
    $college = isset($body['college']) ? trim((string)$body['college']) : null;
    $branch = isset($body['branch']) ? trim((string)$body['branch']) : null;
    $semester = isset($body['semester']) ? max(1, min(8, (int)$body['semester'])) : null;
    $graduationYear = isset($body['graduationYear']) ? (int)$body['graduationYear'] : null;
    $phone = isset($body['phone']) ? trim((string)$body['phone']) : null;
    $bio = isset($body['bio']) ? trim((string)$body['bio']) : null;
    $skillsJson = isset($body['skills']) && is_array($body['skills']) ? json_encode(array_values($body['skills'])) : null;

    if ($usn !== null) {
        $dupUsn = $pdo->prepare('SELECT user_id FROM student_profiles WHERE usn = ? AND user_id != ? LIMIT 1');
        $dupUsn->execute([$usn, $userId]);
        if ($dupUsn->fetch()) {
            jsonError('This USN is already registered to another student.', 409);
        }
    }

    $pdo->prepare('
        UPDATE student_profiles
        SET usn = COALESCE(?, usn),
            college = COALESCE(?, college),
            branch = COALESCE(?, branch),
            semester = COALESCE(?, semester),
            graduation_year = COALESCE(?, graduation_year),
            phone = COALESCE(?, phone),
            bio = COALESCE(?, bio),
            skills_json = COALESCE(?, skills_json),
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
    ')->execute([$usn, $college, $branch, $semester, $graduationYear, $phone, $bio, $skillsJson, $userId]);

    $updatedUser = fetchSanitizedUser($userId);
    jsonSuccess($updatedUser, 'Profile updated successfully.');
}

if ($uri === '/api/users/progress' && ($method === 'GET' || $method === 'PUT' || $method === 'POST')) {
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS user_progress (
                user_id INTEGER PRIMARY KEY,
                progress_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS user_progress (
                user_id BIGINT UNSIGNED PRIMARY KEY,
                progress_json LONGTEXT NOT NULL,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    }

    if ($method === 'GET') {
        $st = $pdo->prepare('SELECT progress_json, updated_at FROM user_progress WHERE user_id = ? LIMIT 1');
        $st->execute([$userId]);
        $row = $st->fetch();
        $decoded = $row ? json_decode((string)$row['progress_json'], true) : [];
        jsonSuccess([
            'progress' => is_array($decoded) ? $decoded : [],
            'updatedAt' => $row['updated_at'] ?? null,
        ]);
    }

    $body = readJsonBody();
    $progressData = $body['progress'] ?? $body;
    $encoded = json_encode($progressData);
    if (Database::driver() === 'sqlite') {
        $pdo->prepare("INSERT INTO user_progress (user_id, progress_json, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = datetime('now')")
            ->execute([$userId, $encoded]);
    } else {
        $pdo->prepare('INSERT INTO user_progress (user_id, progress_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE progress_json = VALUES(progress_json)')
            ->execute([$userId, $encoded]);
    }
    jsonSuccess(['progress' => $progressData], 'Progress saved.');
}

if ($uri === '/api/users/avatar' && $method === 'POST') {
    if (empty($_FILES['avatar']) || ($_FILES['avatar']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        jsonError('Please upload a valid profile photo.', 400);
    }
    $file = $_FILES['avatar'];
    if ((int)$file['size'] > 2 * 1024 * 1024) {
        jsonError('Profile photo must be smaller than 2 MB.', 400);
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file((string)$file['tmp_name']);
    $extMap = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];
    if (!isset($extMap[$mime])) {
        jsonError('Profile photo must be PNG, JPG, or WEBP.', 400);
    }
    $avatarDir = __DIR__ . '/../uploads/avatars';
    if (!is_dir($avatarDir)) {
        mkdir($avatarDir, 0775, true);
    }
    $fileName = 'avatar_' . $userId . '_' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
    move_uploaded_file((string)$file['tmp_name'], $avatarDir . '/' . $fileName);
    $photoUrl = 'http://localhost:8000/api/users/avatar/' . $fileName;
    $pdo->prepare('UPDATE users SET profile_photo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$photoUrl, $userId]);
    jsonSuccess(fetchSanitizedUser($userId), 'Profile photo updated.');
}

if (preg_match('#^/api/users/avatar/([A-Za-z0-9_.-]+)$#', $uri, $m) && $method === 'GET') {
    $filePath = __DIR__ . '/../uploads/avatars/' . basename($m[1]);
    if (!is_file($filePath)) {
        jsonError('Avatar not found.', 404);
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    header('Content-Type: ' . ($finfo->file($filePath) ?: 'image/png'));
    header('Content-Length: ' . filesize($filePath));
    readfile($filePath);
    exit;
}

jsonError('Unsupported user/notifications endpoint.', 404);
