<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$admin = requireRole('ADMIN');
$pdo = Database::connection();

if (Database::driver() === 'sqlite') {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS vtu_resources (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL, branch TEXT NOT NULL, semester INTEGER NOT NULL,
            scheme TEXT NOT NULL, subject TEXT NOT NULL, resource_type TEXT NOT NULL,
            file_name TEXT NOT NULL, stored_path TEXT NOT NULL, file_size INTEGER NOT NULL,
            source_url TEXT NULL, file_hash TEXT NULL,
            status TEXT NOT NULL DEFAULT 'APPROVED', review_feedback TEXT NULL,
            uploaded_by INTEGER NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS certificates (
            id INTEGER PRIMARY KEY AUTOINCREMENT, certificate_code TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL, course_id TEXT NOT NULL, course_title TEXT NOT NULL,
            student_name TEXT NOT NULL, issued_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS motivational_quotes (
            id INTEGER PRIMARY KEY AUTOINCREMENT, quote_text TEXT NOT NULL,
            author TEXT NOT NULL DEFAULT 'EduPath', is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admin_id INTEGER NOT NULL,
            admin_email TEXT NOT NULL,
            action TEXT NOT NULL,
            target_type TEXT NOT NULL,
            target_id TEXT NOT NULL,
            details TEXT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
    ");
}

function recordAuditLog(PDO $pdo, array $admin, string $action, string $targetType, string $targetId, string $details = ''): void
{
    try {
        $pdo->prepare('INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([(int)$admin['id'], (string)$admin['email'], $action, $targetType, $targetId, substr($details, 0, 250)]);
    } catch (Throwable $e) {
        // ignore logging failure
    }
}

function adminTableExists(PDO $pdo, string $table): bool
{
    if (Database::driver() === 'sqlite') {
        $stmt = $pdo->prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1");
    } else {
        $stmt = $pdo->prepare('SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1');
    }

    $stmt->execute([$table]);
    return (bool)$stmt->fetchColumn();
}

if ($uri === '/api/admin/clear-user-content' && $method === 'POST') {
    $body = readJsonBody();
    if (($body['confirmation'] ?? '') !== 'DELETE STUDENT ACCOUNTS') {
        jsonError('Type DELETE STUDENT ACCOUNTS to confirm this action.', 400);
    }

    $studentIds = "SELECT id FROM users WHERE UPPER(role) = 'STUDENT'";
    $studentUserIds = array_map(
        'intval',
        $pdo->query("SELECT id FROM users WHERE UPPER(role) = 'STUDENT'")->fetchAll(PDO::FETCH_COLUMN)
    );
    $filesToDelete = ['notes' => [], 'vtu' => []];

    if (adminTableExists($pdo, 'personal_notes')) {
        $stmt = $pdo->query("
            SELECT pn.stored_path
            FROM personal_notes pn
            JOIN users u ON u.id = pn.user_id
            WHERE UPPER(u.role) = 'STUDENT'
              AND pn.source_type = 'device_upload'
              AND COALESCE(pn.stored_path, '') <> ''
        ");
        $filesToDelete['notes'] = $stmt->fetchAll(PDO::FETCH_COLUMN);
    }

    if (adminTableExists($pdo, 'vtu_resources')) {
        $stmt = $pdo->query("
            SELECT vr.stored_path
            FROM vtu_resources vr
            JOIN users u ON u.id = vr.uploaded_by
            WHERE UPPER(u.role) = 'STUDENT'
              AND COALESCE(vr.stored_path, '') <> ''
        ");
        $filesToDelete['vtu'] = $stmt->fetchAll(PDO::FETCH_COLUMN);
    }

    $deletedRecords = [];
    $auditLogged = false;

    try {
        $pdo->beginTransaction();

        $deleteTargets = [
            'student_course_submissions' => ['student_courses', 'creator_id'],
            'lesson_progress' => ['lesson_progress', 'user_id'],
            'quiz_attempts' => ['quiz_attempts', 'user_id'],
            'coding_submissions' => ['coding_submissions', 'user_id'],
            'certificates' => ['certificates', 'user_id'],
            'notifications' => ['notifications', 'user_id'],
            'personal_notes' => ['personal_notes', 'user_id'],
            'student_profiles' => ['student_profiles', 'user_id'],
            'email_verifications' => ['email_verifications', 'user_id'],
            'password_resets' => ['password_resets', 'user_id'],
            'auth_sessions' => ['auth_sessions', 'user_id'],
        ];

        foreach ($deleteTargets as $resultKey => [$table, $userColumn]) {
            if (!adminTableExists($pdo, $table)) {
                continue;
            }

            $stmt = $pdo->prepare("DELETE FROM {$table} WHERE {$userColumn} IN ({$studentIds})");
            $stmt->execute();
            $deletedRecords[$resultKey] = $stmt->rowCount();
        }

        if (adminTableExists($pdo, 'vtu_resources')) {
            $stmt = $pdo->prepare("DELETE FROM vtu_resources WHERE uploaded_by IN ({$studentIds})");
            $stmt->execute();
            $deletedRecords['student_vtu_resources'] = $stmt->rowCount();
        }

        if (adminTableExists($pdo, 'users')) {
            $stmt = $pdo->prepare("DELETE FROM users WHERE UPPER(role) = 'STUDENT'");
            $stmt->execute();
            $deletedRecords['student_accounts'] = $stmt->rowCount();
        }

        if (adminTableExists($pdo, 'audit_logs')) {
            $deletedAccountCount = $deletedRecords['student_accounts'] ?? 0;
            $deletedProfileCount = $deletedRecords['student_profiles'] ?? 0;
            $relatedRecordCount = array_sum($deletedRecords) - $deletedAccountCount - $deletedProfileCount;
            $pdo->prepare('INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([
                    (int)$admin['id'],
                    (string)$admin['email'],
                    'DELETE_STUDENT_ACCOUNTS',
                    'student_data',
                    'all_students',
                    sprintf(
                        'Accounts: %d; profiles: %d; related PHP records: %d',
                        $deletedAccountCount,
                        $deletedProfileCount,
                        $relatedRecordCount
                    ),
                ]);
            $auditLogged = true;
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('Admin delete-student-data failed: ' . $e->getMessage());
        jsonError('Could not delete student data. No database changes were committed.', 500);
    }

    $deletedFiles = 0;
    $fileCleanupFailures = 0;
    $uploadDirectories = [
        'notes' => __DIR__ . '/../uploads/notes',
        'vtu' => __DIR__ . '/../uploads/vtu',
    ];

    foreach ($filesToDelete as $type => $storedPaths) {
        foreach ($storedPaths as $storedPath) {
            $filename = basename((string)$storedPath);
            if ($filename === '' || $filename === '.' || $filename === '..') {
                $fileCleanupFailures++;
                continue;
            }

            $filePath = $uploadDirectories[$type] . DIRECTORY_SEPARATOR . $filename;
            if (!is_file($filePath)) {
                continue;
            }
            if (unlink($filePath)) {
                $deletedFiles++;
            } else {
                $fileCleanupFailures++;
            }
        }
    }

    $avatarDirectory = __DIR__ . '/../uploads/avatars';
    if (is_dir($avatarDirectory)) {
        foreach ($studentUserIds as $studentId) {
            $avatarFiles = glob($avatarDirectory . DIRECTORY_SEPARATOR . 'avatar_' . $studentId . '_*');
            if ($avatarFiles === false) {
                $fileCleanupFailures++;
                continue;
            }

            foreach ($avatarFiles as $avatarFile) {
                $avatarName = basename($avatarFile);
                if (
                    !preg_match('/^avatar_' . $studentId . '_[a-f0-9]{8}\.(?:png|jpg|webp)$/D', $avatarName)
                    || !is_file($avatarFile)
                ) {
                    continue;
                }
                if (unlink($avatarFile)) {
                    $deletedFiles++;
                } else {
                    $fileCleanupFailures++;
                }
            }
        }
    }

    $message = $fileCleanupFailures > 0
        ? 'Student accounts and PHP records were deleted, but some uploaded files could not be removed.'
        : 'Student accounts and PHP data deleted.';

    jsonSuccess([
        'deletedRecords' => $deletedRecords,
        'deletedRecordCount' => array_sum($deletedRecords),
        'deletedFiles' => $deletedFiles,
        'fileCleanupFailures' => $fileCleanupFailures,
        'auditLogged' => $auditLogged,
    ], $message);
}

if ($uri === '/api/admin/overview' && $method === 'GET') {
    $students = $pdo->query("
        SELECT u.id, u.name, u.email, u.role, u.is_active, u.email_verified_at, u.created_at,
               p.usn, p.branch, p.semester, p.college
        FROM users u
        LEFT JOIN student_profiles p ON p.user_id = u.id
        ORDER BY u.id DESC
    ")->fetchAll();

    $vtuResources = $pdo->query('SELECT id, title, branch, semester, scheme, subject, resource_type, file_name, status, review_feedback, uploaded_by, created_at FROM vtu_resources ORDER BY id DESC')->fetchAll();
    $certificates = $pdo->query('SELECT id, certificate_code, student_name, course_title, issued_at FROM certificates ORDER BY id DESC')->fetchAll();
    $quotes = $pdo->query('SELECT id, quote_text, author, is_active FROM motivational_quotes ORDER BY id DESC')->fetchAll();
    $auditLogs = $pdo->query('SELECT id, admin_email, action, target_type, target_id, details, created_at FROM audit_logs ORDER BY id DESC LIMIT 30')->fetchAll();

    jsonSuccess([
        'stats' => [
            'studentsCount' => count(array_filter($students, fn($s) => strtoupper((string)$s['role']) === 'STUDENT')),
            'vtuResourcesCount' => count(array_filter($vtuResources, fn($r) => ($r['status'] ?? 'APPROVED') === 'APPROVED')),
            'pendingNotesCount' => count(array_filter($vtuResources, fn($r) => ($r['status'] ?? '') === 'PENDING_REVIEW')),
            'certificatesCount' => count($certificates),
            'quotesCount' => count($quotes),
        ],
        'students' => $students,
        'vtuResources' => $vtuResources,
        'certificates' => $certificates,
        'quotes' => $quotes,
        'auditLogs' => $auditLogs,
    ]);
}

if (preg_match('#^/api/admin/vtu-notes/(\d+)/moderate$#', $uri, $m) && $method === 'POST') {
    $noteId = (int)$m[1];
    $body = readJsonBody();
    $status = strtoupper(trim((string)($body['status'] ?? '')));
    $feedback = trim((string)($body['reviewFeedback'] ?? ''));

    if (!in_array($status, ['APPROVED', 'REJECTED'], true)) {
        jsonError('Invalid note moderation status.', 400);
    }
    if ($status === 'REJECTED' && $feedback === '') {
        jsonError('Please provide rejection feedback.', 400);
    }

    $stmt = $pdo->prepare('SELECT id, title, uploaded_by FROM vtu_resources WHERE id = ? LIMIT 1');
    $stmt->execute([$noteId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonError('VTU note resource not found.', 404);
    }

    $pdo->prepare('UPDATE vtu_resources SET status = ?, review_feedback = ? WHERE id = ?')
        ->execute([$status, $status === 'APPROVED' ? null : $feedback, $noteId]);

    if (!empty($row['uploaded_by'])) {
        $msg = $status === 'APPROVED'
            ? "Your uploaded VTU note \"{$row['title']}\" was approved and is now live in VTU Resources."
            : "Your uploaded VTU note \"{$row['title']}\" was rejected: {$feedback}";
        $pdo->prepare('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)')
            ->execute([(int)$row['uploaded_by'], 'VTU Note Review Update', $msg, $status === 'APPROVED' ? 'success' : 'warning']);
    }

    recordAuditLog($pdo, $admin, "NOTE_{$status}", 'vtu_resource', (string)$noteId, $row['title']);
    jsonSuccess(['id' => $noteId, 'status' => $status], 'VTU note moderation updated.');
}

if (preg_match('#^/api/admin/users/(\d+)/toggle-active$#', $uri, $m) && $method === 'POST') {
    $targetId = (int)$m[1];
    if ($targetId === (int)$admin['id']) {
        jsonError('Cannot suspend your own administrator account.', 400);
    }
    $stmt = $pdo->prepare('SELECT id, email, is_active FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$targetId]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonError('User not found.', 404);
    }
    $nextActive = ((int)$row['is_active'] === 1) ? 0 : 1;
    $pdo->prepare('UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$nextActive, $targetId]);
    recordAuditLog($pdo, $admin, $nextActive ? 'ACTIVATE_USER' : 'SUSPEND_USER', 'user', (string)$targetId, (string)$row['email']);
    jsonSuccess(['id' => $targetId, 'is_active' => $nextActive], $nextActive ? 'Account activated.' : 'Account suspended.');
}

if ($uri === '/api/admin/quotes' && $method === 'POST') {
    $body = readJsonBody();
    $text = trim((string)($body['quoteText'] ?? ''));
    $author = trim((string)($body['author'] ?? 'EduPath'));
    if ($text === '') {
        jsonError('Quote text is required.', 400);
    }
    $pdo->prepare('INSERT INTO motivational_quotes (quote_text, author) VALUES (?, ?)')->execute([$text, $author ?: 'EduPath']);
    $newId = (int)$pdo->lastInsertId();
    recordAuditLog($pdo, $admin, 'ADD_QUOTE', 'motivational_quote', (string)$newId, $text);
    jsonSuccess(['id' => $newId], 'Quote added.', 201);
}

if (preg_match('#^/api/admin/quotes/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    $qid = (int)$m[1];
    $pdo->prepare('DELETE FROM motivational_quotes WHERE id = ?')->execute([$qid]);
    recordAuditLog($pdo, $admin, 'DELETE_QUOTE', 'motivational_quote', (string)$qid, '');
    jsonSuccess(null, 'Quote deleted.');
}

jsonError('Unsupported admin endpoint.', 404);
