<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

function ensureInternshipRequestsTable(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS internship_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                internship_id TEXT NOT NULL,
                internship_title TEXT NOT NULL,
                user_id INTEGER NULL,
                student_name TEXT NOT NULL DEFAULT 'Guest Student',
                student_email TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
                admin_note TEXT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS internship_requests (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                internship_id VARCHAR(80) NOT NULL,
                internship_title VARCHAR(180) NOT NULL,
                user_id BIGINT UNSIGNED NULL,
                student_name VARCHAR(150) NOT NULL DEFAULT 'Guest Student',
                student_email VARCHAR(190) NOT NULL DEFAULT '',
                status VARCHAR(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
                admin_note TEXT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    }
}

function getCatalogInternships(): array
{
    return [
        [
            'id' => 'google-swe',
            'title' => 'Google – Software Engineering Intern',
            'company' => 'Google',
            'category' => 'Software Engineering',
            'duration' => '10–12 Weeks',
            'mode' => 'Hybrid / Bengaluru & Hyderabad',
            'registrationUrl' => 'https://buildyourfuture.withgoogle.com/internships',
        ],
        [
            'id' => 'microsoft-swe',
            'title' => 'Microsoft – Software Engineering Intern',
            'company' => 'Microsoft',
            'category' => 'Software Engineering',
            'duration' => '8–12 Weeks',
            'mode' => 'Hybrid / Hyderabad & Noida',
            'registrationUrl' => 'https://careers.microsoft.com/students/us/en',
        ],
        [
            'id' => 'ibm-ai-cloud',
            'title' => 'IBM – AI / Cloud Internship',
            'company' => 'IBM',
            'category' => 'AI & Cloud Computing',
            'duration' => '8–16 Weeks',
            'mode' => 'Remote / Bengaluru',
            'registrationUrl' => 'https://www.ibm.com/careers/internships',
        ],
        [
            'id' => 'cisco-net-sec',
            'title' => 'Cisco – Networking / Cybersecurity Intern',
            'company' => 'Cisco',
            'category' => 'Networking & Cybersecurity',
            'duration' => '12 Weeks',
            'mode' => 'Hybrid / Bengaluru',
            'registrationUrl' => 'https://www.cisco.com/c/en/us/about/careers/working-at-cisco/students-and-new-graduate-programs.html',
        ],
        [
            'id' => 'internshala-web',
            'title' => 'Internshala – Web Development Intern',
            'company' => 'Internshala',
            'category' => 'Web Development',
            'duration' => '6–8 Weeks',
            'mode' => 'Remote',
            'registrationUrl' => 'https://internshala.com/internships/web-development-internship',
        ],
        [
            'id' => 'aicte-student',
            'title' => 'AICTE – Student Internship',
            'company' => 'AICTE',
            'category' => 'Engineering & Core Tech',
            'duration' => '4–12 Weeks',
            'mode' => 'Pan-India / Remote & On-site',
            'registrationUrl' => 'https://internship.aicte-india.org/',
        ],
    ];
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = Database::connection();
ensureInternshipRequestsTable($pdo);

// Public list of internships (attaches current user's approval status if signed in)
if ($uri === '/api/internships' && $method === 'GET') {
    $catalog = getCatalogInternships();
    $user = getAuthenticatedUser();
    $statusByInternship = [];

    if ($user) {
        $stmt = $pdo->prepare('SELECT internship_id, status, admin_note FROM internship_requests WHERE user_id = ? ORDER BY id DESC');
        $stmt->execute([(int)$user['id']]);
        foreach ($stmt->fetchAll() as $row) {
            if (!isset($statusByInternship[$row['internship_id']])) {
                $statusByInternship[$row['internship_id']] = [
                    'status' => $row['status'],
                    'adminNote' => $row['admin_note'],
                ];
            }
        }
    }

    foreach ($catalog as &$item) {
        $req = $statusByInternship[$item['id']] ?? null;
        $item['requestStatus'] = $req ? $req['status'] : null;
        $item['adminNote'] = $req ? $req['adminNote'] : null;
    }
    unset($item);

    jsonSuccess($catalog);
}

// Student/visitor requests admin approval before internship registration/login
if ($uri === '/api/internships/request' && $method === 'POST') {
    $body = readJsonBody();
    $internshipId = trim((string)($body['internshipId'] ?? ''));
    $catalog = getCatalogInternships();
    $selected = null;
    foreach ($catalog as $item) {
        if ($item['id'] === $internshipId) {
            $selected = $item;
            break;
        }
    }
    if (!$selected) {
        $customTitle = trim((string)($body['internshipTitle'] ?? ''));
        if ($internshipId === '' || $customTitle === '') {
            jsonError('Selected internship program was not found.', 404);
        }
        $selected = [
            'id' => $internshipId,
            'title' => $customTitle,
            'company' => trim((string)($body['company'] ?? 'Partner')),
            'category' => 'Internship',
            'duration' => '',
            'mode' => '',
            'registrationUrl' => trim((string)($body['registrationUrl'] ?? '')),
        ];
    }

    $user = getAuthenticatedUser();
    $userId = $user ? (int)$user['id'] : null;
    $studentName = $user ? (string)$user['name'] : trim((string)($body['studentName'] ?? 'Guest Student'));
    $studentEmail = $user ? (string)$user['email'] : strtolower(trim((string)($body['studentEmail'] ?? '')));

    if ($userId !== null) {
        $existingStmt = $pdo->prepare('SELECT id, status, admin_note FROM internship_requests WHERE internship_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1');
        $existingStmt->execute([$internshipId, $userId]);
        $existing = $existingStmt->fetch();
        if ($existing) {
            jsonSuccess([
                'requestId' => (int)$existing['id'],
                'internship' => $selected,
                'status' => $existing['status'],
                'adminNote' => $existing['admin_note'],
            ]);
        }
    }

    $ins = $pdo->prepare('INSERT INTO internship_requests (internship_id, internship_title, user_id, student_name, student_email, status) VALUES (?, ?, ?, ?, ?, ?)');
    $ins->execute([
        $selected['id'],
        $selected['title'],
        $userId,
        $studentName !== '' ? $studentName : 'Guest Student',
        $studentEmail,
        'PENDING_APPROVAL',
    ]);

    jsonSuccess([
        'requestId' => (int)$pdo->lastInsertId(),
        'internship' => $selected,
        'status' => 'PENDING_APPROVAL',
        'adminNote' => null,
    ], 'Internship request sent for admin approval.', 201);
}

// Admin: list all internship requests
if ($uri === '/api/admin/internships' && $method === 'GET') {
    requireRole('ADMIN');
    $rows = $pdo->query('SELECT * FROM internship_requests ORDER BY id DESC')->fetchAll();
    jsonSuccess($rows);
}

// Admin: approve or reject internship request
if (preg_match('#^/api/admin/internships/(\d+)/moderate$#', $uri, $m) && $method === 'POST') {
    $admin = requireRole('ADMIN');
    $reqId = (int)$m[1];
    $body = readJsonBody();
    $nextStatus = strtoupper(trim((string)($body['status'] ?? '')));
    $note = trim((string)($body['adminNote'] ?? ''));

    if (!in_array($nextStatus, ['APPROVED', 'REJECTED'], true)) {
        jsonError('Invalid status. Use APPROVED or REJECTED.', 400);
    }

    $upd = $pdo->prepare('UPDATE internship_requests SET status = ?, admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    $upd->execute([$nextStatus, $note !== '' ? $note : null, $reqId]);

    if ($upd->rowCount() === 0) {
        jsonError('Internship request not found.', 404);
    }

    jsonSuccess(['id' => $reqId, 'status' => $nextStatus], "Internship request {$nextStatus}.");
}

jsonError('Internship endpoint not found.', 404);
