<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';
require_once __DIR__ . '/../config/mailer.php';

function ensureStudentCoursesTable(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS student_courses (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                level TEXT NOT NULL,
                branch TEXT NOT NULL DEFAULT 'All Branches',
                semester INTEGER NOT NULL DEFAULT 0,
                duration INTEGER NOT NULL DEFAULT 6,
                description TEXT NOT NULL,
                thumbnail_url TEXT NULL,
                objectives_json TEXT NOT NULL DEFAULT '[]',
                modules_json TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
                review_feedback TEXT NULL,
                creator_id INTEGER NOT NULL,
                creator_name TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS student_courses (
                id VARCHAR(80) PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                category VARCHAR(120) NOT NULL,
                level VARCHAR(32) NOT NULL,
                branch VARCHAR(64) NOT NULL DEFAULT 'All Branches',
                semester INT NOT NULL DEFAULT 0,
                duration INT NOT NULL DEFAULT 6,
                description TEXT NOT NULL,
                thumbnail_url VARCHAR(500) NULL,
                objectives_json LONGTEXT NOT NULL,
                modules_json LONGTEXT NOT NULL,
                status VARCHAR(32) NOT NULL DEFAULT 'PENDING_REVIEW',
                review_feedback TEXT NULL,
                creator_id INT NOT NULL,
                creator_name VARCHAR(150) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    }
}

function sanitizeHttpUrl(?string $url): ?string
{
    if ($url === null) {
        return null;
    }
    $trimmed = trim($url);
    if ($trimmed === '') {
        return null;
    }
    if (str_starts_with($trimmed, 'https://') || str_starts_with($trimmed, 'http://')) {
        return substr($trimmed, 0, 500);
    }
    return null;
}

function formatCourseRowForFrontend(array $row): array
{
    $objectives = json_decode((string)$row['objectives_json'], true);
    $modules = json_decode((string)$row['modules_json'], true);
    if (!is_array($objectives)) {
        $objectives = [];
    }
    if (!is_array($modules)) {
        $modules = [];
    }
    $totalLessons = 0;
    foreach ($modules as $mod) {
        $totalLessons += isset($mod['lessons']) && is_array($mod['lessons']) ? count($mod['lessons']) : 0;
    }

    return [
        'id' => $row['id'],
        'title' => $row['title'],
        'category' => $row['category'],
        'level' => strtolower((string)$row['level']),
        'branch' => $row['branch'] ?? 'All Branches',
        'semester' => (int)($row['semester'] ?? 0),
        'rating' => 5.0,
        'enrolled' => 0,
        'duration' => (int)$row['duration'],
        'lessonsCount' => max(1, $totalLessons),
        'instructor' => $row['creator_name'],
        'color' => 'from-blue-600 via-indigo-600 to-cyan-500',
        'description' => $row['description'],
        'introduction' => $row['description'],
        'thumbnailUrl' => $row['thumbnail_url'] ?? '',
        'objectives' => $objectives,
        'modules' => $modules,
        'status' => $row['status'],
        'reviewFeedback' => $row['review_feedback'],
        'creatorId' => (int)$row['creator_id'],
        'createdAt' => $row['created_at'],
    ];
}

function validateCourseSubmission(array $body): array
{
    $title = trim((string)($body['title'] ?? ''));
    $category = trim((string)($body['category'] ?? ''));
    $level = strtolower(trim((string)($body['level'] ?? 'beginner')));
    $description = trim((string)($body['description'] ?? ''));
    $duration = max(1, min(200, (int)($body['duration'] ?? 4)));
    $thumbnailUrl = sanitizeHttpUrl(isset($body['thumbnailUrl']) ? (string)$body['thumbnailUrl'] : null);

    if (strlen($title) < 4) {
        jsonError('Course title must be at least 4 characters.', 400);
    }
    if ($category === '') {
        jsonError('Please select a course category.', 400);
    }
    if (!in_array($level, ['beginner', 'intermediate', 'advanced'], true)) {
        jsonError('Level must be beginner, intermediate, or advanced.', 400);
    }
    if (strlen($description) < 20) {
        jsonError('Course description must be at least 20 characters.', 400);
    }

    $objectives = [];
    if (isset($body['objectives']) && is_array($body['objectives'])) {
        foreach ($body['objectives'] as $obj) {
            $clean = trim((string)$obj);
            if ($clean !== '') {
                $objectives[] = $clean;
            }
        }
    }

    $rawLessons = isset($body['lessons']) && is_array($body['lessons']) ? $body['lessons'] : [];
    $lessons = [];
    foreach ($rawLessons as $idx => $lesson) {
        $lTitle = trim((string)($lesson['title'] ?? ''));
        if (strlen($lTitle) < 2) {
            continue;
        }
        $videoUrl = sanitizeHttpUrl(isset($lesson['videoUrl']) ? (string)$lesson['videoUrl'] : null);
        $youtubeId = '';
        if ($videoUrl && preg_match('/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/', $videoUrl, $ym)) {
            $youtubeId = $ym[1];
        }
        $lessons[] = [
            'id' => 'lesson-' . ($idx + 1),
            'title' => $lTitle,
            'description' => trim((string)($lesson['description'] ?? $description)),
            'durationMinutes' => max(5, min(180, (int)($lesson['durationMinutes'] ?? 15))),
            'youtubeId' => $youtubeId,
            'videoUrl' => $videoUrl ?? '',
            'youtubeChannel' => 'EduPath Student Creator',
            'youtubeTitle' => $lTitle,
            'codeExample' => [
                'language' => 'python',
                'code' => trim((string)($lesson['practiceCode'] ?? "# Practice exercise for {$lTitle}\nprint('Hello EduPath')")),
            ],
            'resourceNotes' => trim((string)($lesson['notes'] ?? "Study notes for {$lTitle}.")),
            'practiceQuestion' => [
                'question' => trim((string)($lesson['quizQuestion'] ?? "Have you completed the lesson '{$lTitle}'?")),
                'options' => [
                    'Yes, completed and understood the key concepts',
                    'Need to review later',
                ],
                'correctIndex' => 0,
                'explanation' => 'Lesson concept check verified.',
            ],
        ];
    }

    if (count($lessons) === 0) {
        jsonError('Please include at least one lesson with a title.', 400);
    }

    $modules = [
        [
            'id' => 'mod-1',
            'title' => trim((string)($body['moduleTitle'] ?? 'Module 1: Core Lessons')),
            'lessons' => $lessons,
        ],
    ];

    // Students can ONLY save as DRAFT or submit as PENDING_REVIEW
    $status = !empty($body['submitForReview']) ? 'PENDING_REVIEW' : 'DRAFT';

    return [
        'title' => $title,
        'category' => $category,
        'level' => $level,
        'branch' => trim((string)($body['branch'] ?? 'All Branches')) ?: 'All Branches',
        'semester' => max(0, min(8, (int)($body['semester'] ?? 0))),
        'duration' => $duration,
        'description' => $description,
        'thumbnail_url' => $thumbnailUrl,
        'objectives_json' => json_encode($objectives),
        'modules_json' => json_encode($modules),
        'status' => $status,
    ];
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = Database::connection();
ensureStudentCoursesTable($pdo);

if (Database::driver() === 'sqlite') {
    $cols = $pdo->query('PRAGMA table_info(student_courses)')->fetchAll(PDO::FETCH_COLUMN, 1);
    if (!in_array('branch', $cols, true)) {
        $pdo->exec("ALTER TABLE student_courses ADD COLUMN branch TEXT NOT NULL DEFAULT 'All Branches'");
    }
    if (!in_array('semester', $cols, true)) {
        $pdo->exec('ALTER TABLE student_courses ADD COLUMN semester INTEGER NOT NULL DEFAULT 0');
    }
}

// Public / Student read: only PUBLISHED courses
if ($uri === '/api/courses' && $method === 'GET') {
    $requestedId = trim((string)($_GET['id'] ?? ''));
    if ($requestedId !== '') {
        $stmt = $pdo->prepare("SELECT * FROM student_courses WHERE id = ? AND status = 'PUBLISHED' LIMIT 1");
        $stmt->execute([$requestedId]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonError('Course not found.', 404);
        }
        jsonSuccess(formatCourseRowForFrontend($row));
    }

    $stmt = $pdo->query("SELECT * FROM student_courses WHERE status = 'PUBLISHED' ORDER BY created_at DESC");
    $rows = $stmt->fetchAll();
    $formatted = array_map('formatCourseRowForFrontend', $rows);
    jsonSuccess($formatted);
}

// Admin Moderation Endpoints
if ($uri === '/api/admin/courses' && $method === 'GET') {
    requireRole('ADMIN');
    $stmt = $pdo->query('SELECT * FROM student_courses ORDER BY updated_at DESC');
    $rows = $stmt->fetchAll();
    jsonSuccess(array_map('formatCourseRowForFrontend', $rows));
}

if (preg_match('#^/api/admin/courses/([A-Za-z0-9_-]+)/moderate$#', $uri, $m) && $method === 'POST') {
    requireRole('ADMIN');
    $courseId = $m[1];
    $body = readJsonBody();
    $nextStatus = strtoupper(trim((string)($body['status'] ?? '')));
    $feedback = trim((string)($body['reviewFeedback'] ?? ''));

    if (!in_array($nextStatus, ['APPROVED', 'PUBLISHED', 'REJECTED', 'SUSPENDED'], true)) {
        jsonError('Invalid course moderation status.', 400);
    }
    if ($nextStatus === 'REJECTED' && $feedback === '') {
        jsonError('Please provide review feedback when rejecting a course.', 400);
    }

    $stmt = $pdo->prepare('SELECT id, title, creator_id FROM student_courses WHERE id = ? LIMIT 1');
    $stmt->execute([$courseId]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonError('Course not found.', 404);
    }

    $savedFeedback = in_array($nextStatus, ['APPROVED', 'PUBLISHED'], true) ? null : $feedback;
    $pdo->prepare('UPDATE student_courses SET status = ?, review_feedback = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        ->execute([$nextStatus, $savedFeedback, $courseId]);

    // Notify student creator in-app
    $notifMsg = $nextStatus === 'PUBLISHED'
        ? "Your course \"{$existing['title']}\" was approved and published to Trending Courses!"
        : "Course \"{$existing['title']}\" status updated to {$nextStatus}" . ($feedback !== '' ? ": {$feedback}" : '.');
    $pdo->prepare('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)')
        ->execute([
            (int)$existing['creator_id'],
            'Course Review Update',
            $notifMsg,
            $nextStatus === 'PUBLISHED' ? 'success' : 'warning',
        ]);

    jsonSuccess(['id' => $courseId, 'status' => $nextStatus, 'reviewFeedback' => $savedFeedback], 'Course status updated.');
}

// Student Creator Routes
$user = requireAuth();
$userId = (int)$user['id'];

if ($uri === '/api/courses/my' && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT * FROM student_courses WHERE creator_id = ? ORDER BY updated_at DESC');
    $stmt->execute([$userId]);
    $rows = $stmt->fetchAll();
    jsonSuccess(array_map('formatCourseRowForFrontend', $rows));
}

if ($uri === '/api/courses' && $method === 'POST') {
    $body = readJsonBody();
    $data = validateCourseSubmission($body);
    $slugBase = preg_replace('/[^a-z0-9]+/', '-', strtolower($data['title']));
    $id = trim((string)$slugBase, '-') . '-' . bin2hex(random_bytes(3));

    $pdo->prepare('INSERT INTO student_courses (id, title, category, level, branch, semester, duration, description, thumbnail_url, objectives_json, modules_json, status, creator_id, creator_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([
            $id,
            $data['title'],
            $data['category'],
            $data['level'],
            $data['branch'],
            $data['semester'],
            $data['duration'],
            $data['description'],
            $data['thumbnail_url'],
            $data['objectives_json'],
            $data['modules_json'],
            $data['status'],
            $userId,
            (string)$user['name'],
        ]);

    $stmt = $pdo->prepare('SELECT * FROM student_courses WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    jsonSuccess(formatCourseRowForFrontend($stmt->fetch()), 'Course saved.', 201);
}

if (preg_match('#^/api/courses/([A-Za-z0-9_-]+)$#', $uri, $m) && $method === 'PATCH') {
    $courseId = $m[1];
    $stmt = $pdo->prepare('SELECT * FROM student_courses WHERE id = ? AND creator_id = ? LIMIT 1');
    $stmt->execute([$courseId, $userId]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonError('Course not found.', 404);
    }
    if (!in_array($existing['status'], ['DRAFT', 'REJECTED'], true)) {
        jsonError('Only Draft or Rejected courses can be edited and resubmitted.', 400);
    }

    $body = readJsonBody();
    $data = validateCourseSubmission($body);
    $pdo->prepare('UPDATE student_courses SET title = ?, category = ?, level = ?, branch = ?, semester = ?, duration = ?, description = ?, thumbnail_url = ?, objectives_json = ?, modules_json = ?, status = ?, review_feedback = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        ->execute([
            $data['title'],
            $data['category'],
            $data['level'],
            $data['branch'],
            $data['semester'],
            $data['duration'],
            $data['description'],
            $data['thumbnail_url'],
            $data['objectives_json'],
            $data['modules_json'],
            $data['status'],
            $courseId,
        ]);

    $stmt = $pdo->prepare('SELECT * FROM student_courses WHERE id = ? LIMIT 1');
    $stmt->execute([$courseId]);
    jsonSuccess(formatCourseRowForFrontend($stmt->fetch()), 'Course updated.');
}

jsonError("Endpoint not found: {$method} {$uri}", 404);
