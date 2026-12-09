<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

function ensureNotesTable(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS personal_notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                source_type TEXT NOT NULL,
                vtu_resource_id INTEGER NULL,
                title TEXT NOT NULL,
                subject TEXT NOT NULL,
                branch TEXT NOT NULL,
                semester INTEGER NOT NULL,
                description TEXT NULL,
                file_name TEXT NULL,
                stored_path TEXT NULL,
                file_size INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    }
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = Database::connection();
ensureNotesTable($pdo);

// All My Notes endpoints require authenticated user — private notes are strictly owner-only
$user = requireAuth();
$userId = (int)$user['id'];

if ($uri === '/api/notes' && $method === 'GET') {
    $where = ['user_id = ?'];
    $params = [$userId];

    if (!empty($_GET['branch'])) {
        $where[] = 'branch = ?';
        $params[] = (string)$_GET['branch'];
    }
    if (!empty($_GET['semester'])) {
        $where[] = 'semester = ?';
        $params[] = (int)$_GET['semester'];
    }
    if (!empty($_GET['sourceType'])) {
        $where[] = 'source_type = ?';
        $params[] = (string)$_GET['sourceType'];
    }
    if (!empty($_GET['search'])) {
        $q = '%' . strtolower((string)$_GET['search']) . '%';
        $where[] = '(LOWER(title) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(COALESCE(description, \'\')) LIKE ?)';
        $params[] = $q;
        $params[] = $q;
        $params[] = $q;
    }

    $sql = 'SELECT id, source_type, vtu_resource_id, title, subject, branch, semester, description, file_name, file_size, created_at FROM personal_notes WHERE ' . implode(' AND ', $where) . ' ORDER BY id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonSuccess($stmt->fetchAll());
}

// Option 1: Upload PDF from Device
if ($uri === '/api/notes/upload' && $method === 'POST') {
    if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
        jsonError('Please select a valid PDF file.', 400);
    }

    $file = $_FILES['file'];
    if ($file['size'] > 10 * 1024 * 1024) {
        jsonError('Maximum PDF size is 10 MB.', 400);
    }

    $ext = strtolower(pathinfo((string)$file['name'], PATHINFO_EXTENSION));
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if ($ext !== 'pdf' || $mime !== 'application/pdf') {
        jsonError('Only valid PDF files (.pdf) are allowed.', 400);
    }

    $title = trim((string)($_POST['title'] ?? ''));
    $subject = trim((string)($_POST['subject'] ?? ''));
    $branch = trim((string)($_POST['branch'] ?? ''));
    $semester = (int)($_POST['semester'] ?? 0);
    $description = trim((string)($_POST['description'] ?? ''));

    if ($title === '' || $subject === '' || $branch === '' || $semester < 1 || $semester > 8) {
        jsonError('Title, subject, branch, and semester (1-8) are required.', 400);
    }

    $uploadDir = __DIR__ . '/../uploads/notes';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $storedName = 'note_' . $userId . '_' . bin2hex(random_bytes(8)) . '.pdf';
    $dest = $uploadDir . '/' . $storedName;
    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        jsonError('Failed to save uploaded PDF.', 500);
    }

    $pdo->prepare("INSERT INTO personal_notes (user_id, source_type, title, subject, branch, semester, description, file_name, stored_path, file_size) VALUES (?, 'device_upload', ?, ?, ?, ?, ?, ?, ?, ?)")
        ->execute([$userId, $title, $subject, $branch, $semester, $description, basename((string)$file['name']), $storedName, (int)$file['size']]);

    jsonSuccess(['id' => (int)$pdo->lastInsertId()], 'PDF uploaded to My Notes.', 201);
}

// Option 2: Import PDF reference from VTU Resources
if ($uri === '/api/notes/import' && $method === 'POST') {
    $body = readJsonBody();
    $vtuId = (int)($body['vtuResourceId'] ?? 0);
    if ($vtuId <= 0) {
        jsonError('Valid vtuResourceId is required.', 400);
    }

    $vtuStmt = $pdo->prepare('SELECT id, title, branch, semester, subject, file_name, file_size FROM vtu_resources WHERE id = ? LIMIT 1');
    $vtuStmt->execute([$vtuId]);
    $vtu = $vtuStmt->fetch();
    if (!$vtu) {
        jsonError('VTU resource not found.', 404);
    }

    $dup = $pdo->prepare("SELECT id FROM personal_notes WHERE user_id = ? AND source_type = 'vtu_import' AND vtu_resource_id = ? LIMIT 1");
    $dup->execute([$userId, $vtuId]);
    if ($dup->fetch()) {
        jsonError('This VTU PDF is already saved in your My Notes library.', 409);
    }

    $pdo->prepare("INSERT INTO personal_notes (user_id, source_type, vtu_resource_id, title, subject, branch, semester, description, file_name, file_size) VALUES (?, 'vtu_import', ?, ?, ?, ?, ?, ?, ?, ?)")
        ->execute([
            $userId,
            $vtuId,
            (string)$vtu['title'],
            (string)$vtu['subject'],
            (string)$vtu['branch'],
            (int)$vtu['semester'],
            'Imported from VTU Resources',
            (string)$vtu['file_name'],
            (int)$vtu['file_size'],
        ]);

    jsonSuccess(['id' => (int)$pdo->lastInsertId()], 'VTU PDF added to My Notes.', 201);
}

// Owner-only private PDF stream / download
if (preg_match('#^/api/notes/(\d+)/file$#', $uri, $m) && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT * FROM personal_notes WHERE id = ? AND user_id = ? LIMIT 1');
    $stmt->execute([(int)$m[1], $userId]);
    $note = $stmt->fetch();
    if (!$note) {
        jsonError('Note not found or access denied.', 404);
    }

    if ($note['source_type'] === 'vtu_import' && !empty($note['vtu_resource_id'])) {
        $vtuStmt = $pdo->prepare('SELECT file_name, stored_path FROM vtu_resources WHERE id = ? LIMIT 1');
        $vtuStmt->execute([(int)$note['vtu_resource_id']]);
        $vtu = $vtuStmt->fetch();
        if (!$vtu) {
            jsonError('Referenced VTU PDF is no longer available.', 404);
        }
        $filePath = __DIR__ . '/../uploads/vtu/' . basename((string)$vtu['stored_path']);
        $fileName = (string)$vtu['file_name'];
    } else {
        $filePath = __DIR__ . '/../uploads/notes/' . basename((string)$note['stored_path']);
        $fileName = (string)$note['file_name'];
    }

    if (!is_file($filePath)) {
        jsonError('PDF file missing on server.', 404);
    }

    $isDownload = ($_GET['download'] ?? '') === '1';
    header('Content-Type: application/pdf');
    header('Content-Disposition: ' . ($isDownload ? 'attachment' : 'inline') . '; filename="' . str_replace('"', '', $fileName) . '"');
    header('Content-Length: ' . filesize($filePath));
    readfile($filePath);
    exit;
}

// Owner-only delete
if (preg_match('#^/api/notes/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    $stmt = $pdo->prepare('SELECT source_type, stored_path FROM personal_notes WHERE id = ? AND user_id = ? LIMIT 1');
    $stmt->execute([(int)$m[1], $userId]);
    $note = $stmt->fetch();
    if (!$note) {
        jsonError('Note not found or access denied.', 404);
    }

    if ($note['source_type'] === 'device_upload' && !empty($note['stored_path'])) {
        $filePath = __DIR__ . '/../uploads/notes/' . basename((string)$note['stored_path']);
        if (is_file($filePath)) {
            @unlink($filePath);
        }
    }

    $pdo->prepare('DELETE FROM personal_notes WHERE id = ? AND user_id = ?')->execute([(int)$m[1], $userId]);
    jsonSuccess(null, 'Personal note deleted.');
}

jsonError('Unsupported notes endpoint.', 404);
