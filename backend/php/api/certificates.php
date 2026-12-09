<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

function ensureCertTable(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS certificates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                certificate_code TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL,
                course_id TEXT NOT NULL,
                course_title TEXT NOT NULL,
                student_name TEXT NOT NULL,
                issued_at TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(user_id, course_id)
            );
        ");
    }
}

function formatCertificateRecord(array $record): array
{
    $storedItemId = (string)$record['course_id'];
    $isQuizCertificate = strncmp($storedItemId, 'quiz:', 5) === 0;
    $record['certificate_type'] = $isQuizCertificate ? 'quiz' : 'course';
    $record['item_id'] = $isQuizCertificate ? substr($storedItemId, 5) : $storedItemId;
    return $record;
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = Database::connection();
ensureCertTable($pdo);

// Public / student certificate verification by code
if (preg_match('#^/api/certificates/verify/([A-Za-z0-9_-]+)$#', $uri, $m) && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT certificate_code, student_name, course_id, course_title, issued_at FROM certificates WHERE certificate_code = ? LIMIT 1');
    $stmt->execute([$m[1]]);
    $cert = $stmt->fetch();
    if (!$cert) {
        jsonError('Certificate ID not found in verified records.', 404);
    }
    jsonSuccess(formatCertificateRecord($cert));
}

$user = requireAuth();
$userId = (int)$user['id'];

if ($uri === '/api/certificates' && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT id, certificate_code, course_id, course_title, student_name, issued_at FROM certificates WHERE user_id = ? ORDER BY id DESC');
    $stmt->execute([$userId]);
    jsonSuccess(array_map('formatCertificateRecord', $stmt->fetchAll()));
}

if ($uri === '/api/certificates/issue' && $method === 'POST') {
    $body = readJsonBody();
    $itemType = trim((string)($body['itemType'] ?? 'course'));
    $courseId = trim((string)($body['courseId'] ?? ''));
    $courseTitle = trim((string)($body['courseTitle'] ?? ''));
    $completedLessons = (int)($body['completedLessons'] ?? 0);
    $totalLessons = (int)($body['totalLessons'] ?? 0);
    $passingScore = 60;
    $quizId = trim((string)($body['quizId'] ?? ''));
    $quizTitle = trim((string)($body['quizTitle'] ?? ''));
    $quizScore = (int)($body['quizScore'] ?? 0);

    if ($itemType === 'course') {
        if ($courseId === '' || $courseTitle === '' || $totalLessons <= 0) {
            jsonError('Invalid course completion payload.', 400);
        }
        if ($completedLessons < $totalLessons) {
            jsonError("Course incomplete: {$completedLessons}/{$totalLessons} lessons finished.", 400);
        }
        $itemId = $courseId;
        $itemTitle = $courseTitle;
    } elseif ($itemType === 'quiz') {
        if ($quizId === '' || $quizTitle === '' || $quizScore < $passingScore || $quizScore > 100) {
            jsonError("Quiz certificate requires a score of at least {$passingScore}%.", 400);
        }
        $itemId = 'quiz:' . $quizId;
        $itemTitle = $quizTitle;
    } else {
        jsonError('Unsupported certificate item type.', 400);
    }

    $existing = $pdo->prepare('SELECT id, certificate_code, course_id, course_title, student_name, issued_at FROM certificates WHERE user_id = ? AND course_id = ? LIMIT 1');
    $existing->execute([$userId, $itemId]);
    $found = $existing->fetch();
    if ($found) {
        jsonSuccess(formatCertificateRecord($found), 'Certificate already issued.');
    }

    $code = 'EP-' . date('Y') . '-' . strtoupper(substr(preg_replace('/[^a-zA-Z0-9]/', '', $itemId), 0, 6)) . '-' . strtoupper(bin2hex(random_bytes(3)));
    $pdo->prepare('INSERT INTO certificates (certificate_code, user_id, course_id, course_title, student_name) VALUES (?, ?, ?, ?, ?)')
        ->execute([$code, $userId, $itemId, $itemTitle, (string)$user['name']]);

    $pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Certificate Generated', ?, 'success')")
        ->execute([$userId, "Your certificate for {$itemTitle} ({$code}) is ready to download."]);

    $stmt = $pdo->prepare('SELECT id, certificate_code, course_id, course_title, student_name, issued_at FROM certificates WHERE certificate_code = ? LIMIT 1');
    $stmt->execute([$code]);
    jsonSuccess(formatCertificateRecord($stmt->fetch()), 'Certificate issued!', 201);
}

jsonError('Unsupported certificates endpoint.', 404);
