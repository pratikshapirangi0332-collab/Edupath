<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

function ensureVtuTables(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS vtu_resources (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                branch TEXT NOT NULL,
                semester INTEGER NOT NULL,
                scheme TEXT NOT NULL,
                subject TEXT NOT NULL,
                resource_type TEXT NOT NULL,
                file_name TEXT NOT NULL,
                stored_path TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                source_url TEXT NULL,
                file_hash TEXT NULL,
                status TEXT NOT NULL DEFAULT 'APPROVED',
                review_feedback TEXT NULL,
                uploaded_by INTEGER NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS student_exam_rankings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                rank_number INTEGER NOT NULL,
                student_identifier TEXT NOT NULL,
                usn_masked TEXT NOT NULL,
                branch TEXT NOT NULL,
                semester INTEGER NOT NULL,
                scheme TEXT NOT NULL,
                exam_year TEXT NOT NULL,
                verified_score TEXT NOT NULL,
                result_source TEXT NOT NULL,
                verified INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(branch, semester, scheme, exam_year, usn_masked)
            );

            CREATE TABLE IF NOT EXISTS university_rankings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                university_name TEXT NOT NULL,
                ranking_body TEXT NOT NULL DEFAULT 'NIRF',
                ranking_year INTEGER NOT NULL,
                category TEXT NOT NULL,
                rank_position TEXT NULL,
                source_url TEXT NOT NULL,
                notes TEXT NULL,
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    }

    if (Database::driver() === 'sqlite') {
        $cols = $pdo->query('PRAGMA table_info(vtu_resources)')->fetchAll(PDO::FETCH_COLUMN, 1);
        if (!in_array('status', $cols, true)) {
            $pdo->exec("ALTER TABLE vtu_resources ADD COLUMN status TEXT NOT NULL DEFAULT 'APPROVED'");
        }
        if (!in_array('review_feedback', $cols, true)) {
            $pdo->exec('ALTER TABLE vtu_resources ADD COLUMN review_feedback TEXT NULL');
        }
    }

    // Seed official NIRF reference entry without fabricating an unverified numeric rank
    $cnt = (int)$pdo->query('SELECT COUNT(*) FROM university_rankings')->fetchColumn();
    if ($cnt === 0) {
        $pdo->prepare("INSERT INTO university_rankings (university_name, ranking_body, ranking_year, category, rank_position, source_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?)")
            ->execute([
                'Visvesvaraya Technological University (VTU)',
                'NIRF India',
                2024,
                'Engineering / University',
                'Verify on official NIRF portal',
                'https://www.nirfindia.org/',
                'Administrators can update this record with the exact verified NIRF rank band/position directly from nirfindia.org.',
            ]);
    }
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = Database::connection();
ensureVtuTables($pdo);

// List VTU resources with filters (only APPROVED resources shown publicly)
if ($uri === '/api/vtu/resources' && $method === 'GET') {
    $where = ["COALESCE(status, 'APPROVED') = 'APPROVED'"];
    $params = [];

    if (!empty($_GET['branch'])) {
        $where[] = 'branch = ?';
        $params[] = (string)$_GET['branch'];
    }
    if (!empty($_GET['semester'])) {
        $where[] = 'semester = ?';
        $params[] = (int)$_GET['semester'];
    }
    if (!empty($_GET['scheme'])) {
        $where[] = 'scheme = ?';
        $params[] = (string)$_GET['scheme'];
    }
    if (!empty($_GET['resourceType'])) {
        $where[] = 'resource_type = ?';
        $params[] = (string)$_GET['resourceType'];
    }
    if (!empty($_GET['subject'])) {
        $where[] = 'LOWER(subject) LIKE ?';
        $params[] = '%' . strtolower((string)$_GET['subject']) . '%';
    }
    if (!empty($_GET['search'])) {
        $q = '%' . strtolower((string)$_GET['search']) . '%';
        $where[] = '(LOWER(title) LIKE ? OR LOWER(subject) LIKE ?)';
        $params[] = $q;
        $params[] = $q;
    }

    $sql = 'SELECT id, title, branch, semester, scheme, subject, resource_type, file_name, file_size, created_at FROM vtu_resources';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonSuccess($stmt->fetchAll());
}

// Admin upload VTU PDF resource
if ($uri === '/api/vtu/resources' && $method === 'POST') {
    $admin = requireRole('ADMIN');
    if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
        jsonError('Please attach a valid PDF file.', 400);
    }

    $file = $_FILES['file'];
    if ($file['size'] > 15 * 1024 * 1024) {
        jsonError('PDF file must be 15 MB or smaller.', 400);
    }

    $ext = strtolower(pathinfo((string)$file['name'], PATHINFO_EXTENSION));
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if ($ext !== 'pdf' || $mime !== 'application/pdf') {
        jsonError('Only valid PDF files (.pdf) are allowed.', 400);
    }

    $title = trim((string)($_POST['title'] ?? ''));
    $branch = trim((string)($_POST['branch'] ?? ''));
    $semester = (int)($_POST['semester'] ?? 0);
    $scheme = trim((string)($_POST['scheme'] ?? '2022 Scheme'));
    $subject = trim((string)($_POST['subject'] ?? ''));
    $resourceType = trim((string)($_POST['resourceType'] ?? 'Notes'));

    if ($title === '' || $branch === '' || $semester < 1 || $semester > 8 || $subject === '') {
        jsonError('Title, branch, semester (1-8), and subject are required.', 400);
    }

    $uploadDir = __DIR__ . '/../uploads/vtu';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $storedName = 'vtu_' . bin2hex(random_bytes(8)) . '.pdf';
    $destPath = $uploadDir . '/' . $storedName;
    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        jsonError('Failed to save uploaded PDF.', 500);
    }

    $stmt = $pdo->prepare('INSERT INTO vtu_resources (title, branch, semester, scheme, subject, resource_type, file_name, stored_path, file_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$title, $branch, $semester, $scheme, $subject, $resourceType, basename((string)$file['name']), $storedName, (int)$file['size'], (int)$admin['id']]);
    $id = (int)$pdo->lastInsertId();

    jsonSuccess(['id' => $id, 'title' => $title], 'VTU resource uploaded.', 201);
}

// Stream / download VTU PDF
if (preg_match('#^/api/vtu/resources/(\d+)/file$#', $uri, $m) && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT file_name, stored_path FROM vtu_resources WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$m[1]]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonError('VTU resource not found.', 404);
    }

    $filePath = __DIR__ . '/../uploads/vtu/' . basename((string)$row['stored_path']);
    if (!is_file($filePath)) {
        jsonError('PDF file missing on server.', 404);
    }

    $isDownload = ($_GET['download'] ?? '') === '1';
    header('Content-Type: application/pdf');
    header('Content-Disposition: ' . ($isDownload ? 'attachment' : 'inline') . '; filename="' . str_replace('"', '', (string)$row['file_name']) . '"');
    header('Content-Length: ' . filesize($filePath));
    readfile($filePath);
    exit;
}

// Student's own uploaded VTU notes ("My Uploaded Notes")
if ($uri === '/api/vtu/my-notes' && $method === 'GET') {
    $user = requireAuth();
    $stmt = $pdo->prepare('SELECT id, title, branch, semester, scheme, subject, resource_type, file_name, file_size, status, review_feedback, created_at FROM vtu_resources WHERE uploaded_by = ? ORDER BY id DESC');
    $stmt->execute([(int)$user['id']]);
    jsonSuccess($stmt->fetchAll());
}

// Student uploads a VTU note PDF -> starts as PENDING_REVIEW (never auto-published)
if ($uri === '/api/vtu/student-upload' && $method === 'POST') {
    $user = requireAuth();
    $title = trim((string)($_POST['title'] ?? ''));
    $branch = trim((string)($_POST['branch'] ?? ''));
    $semester = (int)($_POST['semester'] ?? 0);
    $scheme = trim((string)($_POST['scheme'] ?? '2022 Scheme'));
    $subject = trim((string)($_POST['subject'] ?? ''));
    $resourceType = trim((string)($_POST['resourceType'] ?? 'Notes'));

    if ($title === '' || $branch === '' || $semester < 1 || $semester > 8 || $subject === '') {
        jsonError('Title, branch, semester (1-8), and subject are required.', 400);
    }
    if (empty($_FILES['file']) || ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        jsonError('Please upload a valid PDF file.', 400);
    }
    $file = $_FILES['file'];
    if ((int)$file['size'] > 15 * 1024 * 1024) {
        jsonError('PDF file exceeds maximum allowed size of 15 MB.', 400);
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file((string)$file['tmp_name']);
    if ($mime !== 'application/pdf') {
        jsonError('Only genuine PDF files are allowed.', 400);
    }
    $head = file_get_contents((string)$file['tmp_name'], false, null, 0, 5);
    if ($head !== '%PDF-') {
        jsonError('Uploaded file does not have a valid PDF signature.', 400);
    }

    $uploadDir = __DIR__ . '/../uploads/vtu';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }
    $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string)$file['name']);
    $storedName = 'student_vtu_' . bin2hex(random_bytes(8)) . '.pdf';
    move_uploaded_file((string)$file['tmp_name'], $uploadDir . '/' . $storedName);

    $pdo->prepare("INSERT INTO vtu_resources (title, branch, semester, scheme, subject, resource_type, file_name, stored_path, file_size, status, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_REVIEW', ?)")
        ->execute([$title, $branch, $semester, $scheme, $subject, $resourceType, $safeName, $storedName, (int)$file['size'], (int)$user['id']]);

    jsonSuccess(['id' => (int)$pdo->lastInsertId(), 'status' => 'PENDING_REVIEW'], 'Uploaded! Pending administrator approval before appearing publicly.', 201);
}

// Admin delete VTU resource
if (preg_match('#^/api/vtu/resources/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    requireRole('ADMIN');
    $stmt = $pdo->prepare('SELECT stored_path FROM vtu_resources WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$m[1]]);
    $row = $stmt->fetch();
    if (!$row) {
        jsonError('VTU resource not found.', 404);
    }
    $filePath = __DIR__ . '/../uploads/vtu/' . basename((string)$row['stored_path']);
    if (is_file($filePath)) {
        @unlink($filePath);
    }
    $pdo->prepare('DELETE FROM vtu_resources WHERE id = ?')->execute([(int)$m[1]]);
    jsonSuccess(null, 'VTU resource removed.');
}

// Rankings GET / POST / DELETE
if ($uri === '/api/vtu/rankings' && $method === 'GET') {
    $rows = $pdo->query('SELECT * FROM university_rankings ORDER BY ranking_year DESC, id DESC')->fetchAll();
    jsonSuccess($rows);
}

if ($uri === '/api/vtu/rankings' && $method === 'POST') {
    requireRole('ADMIN');
    $body = readJsonBody();
    $univ = trim((string)($body['universityName'] ?? 'Visvesvaraya Technological University (VTU)'));
    $rankingBody = trim((string)($body['rankingBody'] ?? 'NIRF'));
    $year = (int)($body['rankingYear'] ?? date('Y'));
    $category = trim((string)($body['category'] ?? ''));
    $rankPos = trim((string)($body['rankPosition'] ?? ''));
    $sourceUrl = trim((string)($body['sourceUrl'] ?? 'https://www.nirfindia.org/'));
    $notes = trim((string)($body['notes'] ?? ''));

    if ($category === '' || $sourceUrl === '') {
        jsonError('Category and verified source URL are required.', 400);
    }

    $pdo->prepare('INSERT INTO university_rankings (university_name, ranking_body, ranking_year, category, rank_position, source_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$univ, $rankingBody, $year, $category, $rankPos, $sourceUrl, $notes]);
    jsonSuccess(['id' => (int)$pdo->lastInsertId()], 'Ranking record saved.', 201);
}

if (preg_match('#^/api/vtu/rankings/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    requireRole('ADMIN');
    $pdo->prepare('DELETE FROM university_rankings WHERE id = ?')->execute([(int)$m[1]]);
    jsonSuccess(null, 'Ranking entry deleted.');
}

// VTU Student Performance Rankings (Verified Exam Results)
if ($uri === '/api/vtu/student-rankings' && $method === 'GET') {
    $where = ['verified = 1'];
    $params = [];
    if (!empty($_GET['branch'])) {
        $where[] = 'branch = ?';
        $params[] = strtoupper((string)$_GET['branch']);
    }
    if (!empty($_GET['semester'])) {
        $where[] = 'semester = ?';
        $params[] = (int)$_GET['semester'];
    }
    if (!empty($_GET['scheme'])) {
        $where[] = 'scheme = ?';
        $params[] = (string)$_GET['scheme'];
    }
    if (!empty($_GET['examYear'])) {
        $where[] = 'exam_year = ?';
        $params[] = (string)$_GET['examYear'];
    }
    $sql = 'SELECT * FROM student_exam_rankings WHERE ' . implode(' AND ', $where) . ' ORDER BY rank_number ASC, id ASC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonSuccess($stmt->fetchAll());
}

if ($uri === '/api/vtu/student-rankings' && $method === 'POST') {
    requireRole('ADMIN');
    $body = readJsonBody();
    $rankNum = max(1, (int)($body['rankNumber'] ?? 1));
    $studentId = trim((string)($body['studentIdentifier'] ?? ''));
    $usnMasked = strtoupper(trim((string)($body['usnMasked'] ?? '')));
    $branch = strtoupper(trim((string)($body['branch'] ?? 'CSE')));
    $semester = (int)($body['semester'] ?? 1);
    $scheme = trim((string)($body['scheme'] ?? '2022 Scheme'));
    $examYear = trim((string)($body['examYear'] ?? date('Y')));
    $verifiedScore = trim((string)($body['verifiedScore'] ?? ''));
    $resultSource = trim((string)($body['resultSource'] ?? ''));

    if ($studentId === '' || $usnMasked === '' || $verifiedScore === '' || $resultSource === '') {
        jsonError('Student identifier, masked USN, verified score, and result source are required.', 400);
    }

    try {
        $pdo->prepare('INSERT INTO student_exam_rankings (rank_number, student_identifier, usn_masked, branch, semester, scheme, exam_year, verified_score, result_source, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)')
            ->execute([$rankNum, $studentId, $usnMasked, $branch, $semester, $scheme, $examYear, $verifiedScore, $resultSource]);
    } catch (Throwable $e) {
        jsonError('Duplicate ranking record for this USN, semester, and exam year.', 409);
    }
    jsonSuccess(['id' => (int)$pdo->lastInsertId()], 'Student exam ranking saved.', 201);
}

if (preg_match('#^/api/vtu/student-rankings/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    requireRole('ADMIN');
    $pdo->prepare('DELETE FROM student_exam_rankings WHERE id = ?')->execute([(int)$m[1]]);
    jsonSuccess(null, 'Student exam ranking entry deleted.');
}

jsonError('Unsupported VTU endpoint.', 404);
