<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

const JUDGE0_LANGUAGES = [
    'c' => 50,
    'cpp' => 54,
    'java' => 62,
    'python' => 71,
    'javascript' => 63,
];

function isJudge0Ready(): bool
{
    return env('JUDGE0_API_URL') !== '' && env('JUDGE0_API_KEY') !== '';
}

function executeLocally(string $language, string $sourceCode, string $stdin): ?array
{
    $pythonCmd = 'python';
    $bundledPy = 'C:\\Program Files\\MySQL\\MySQL Workbench 8.0\\swb\\shell\\lib\\Python3.13\\python.exe';
    if (is_file($bundledPy)) {
        $pythonCmd = '"' . $bundledPy . '"';
    }
    $extMap = [
        'python' => ['ext' => 'py', 'cmd' => $pythonCmd],
        'javascript' => ['ext' => 'js', 'cmd' => 'node'],
    ];
    if (!isset($extMap[$language])) {
        return null;
    }

    $tmpBase = tempnam(sys_get_temp_dir(), 'edupath_code_');
    if ($tmpBase === false) {
        throw new RuntimeException('Unable to create temporary execution file.');
    }
    $srcFile = $tmpBase . '.' . $extMap[$language]['ext'];
    @unlink($tmpBase);
    file_put_contents($srcFile, $sourceCode);

    $cmd = $extMap[$language]['cmd'] . ' ' . escapeshellarg($srcFile);
    $desc = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];
    $start = microtime(true);
    $proc = @proc_open($cmd, $desc, $pipes);
    if (!is_resource($proc)) {
        @unlink($srcFile);
        return null;
    }

    fwrite($pipes[0], $stdin);
    fclose($pipes[0]);

    stream_set_blocking($pipes[1], false);
    stream_set_blocking($pipes[2], false);
    $stdout = '';
    $stderr = '';
    $timedOut = false;

    while (true) {
        $status = proc_get_status($proc);
        $stdout .= stream_get_contents($pipes[1]);
        $stderr .= stream_get_contents($pipes[2]);
        if (!$status['running']) {
            break;
        }
        if ((microtime(true) - $start) > 5.0) {
            $timedOut = true;
            proc_terminate($proc);
            break;
        }
        usleep(20000);
    }

    $stdout .= stream_get_contents($pipes[1]);
    $stderr .= stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $exitCode = proc_close($proc);
    @unlink($srcFile);

    $elapsed = number_format(microtime(true) - $start, 3, '.', '');
    if ($timedOut) {
        return [
            'status' => ['id' => 5, 'description' => 'Time Limit Exceeded'],
            'stdout' => $stdout,
            'stderr' => 'Execution timed out after 5 seconds.',
            'compile_output' => '',
            'time' => $elapsed,
            'memory' => null,
        ];
    }

    return [
        'status' => [
            'id' => $exitCode === 0 ? 3 : 11,
            'description' => $exitCode === 0 ? 'Accepted' : 'Runtime Error',
        ],
        'stdout' => $stdout,
        'stderr' => $stderr,
        'compile_output' => '',
        'time' => $elapsed,
        'memory' => null,
    ];
}

function callJudge0(string $sourceCode, int $languageId, string $stdin): array
{
    $baseUrl = rtrim(env('JUDGE0_API_URL'), '/');
    $endpoint = $baseUrl . '/submissions?base64_encoded=false&wait=true';

    $headers = [
        'Content-Type: application/json',
        'X-RapidAPI-Key: ' . env('JUDGE0_API_KEY'),
    ];
    if (env('JUDGE0_API_HOST') !== '') {
        $headers[] = 'X-RapidAPI-Host: ' . env('JUDGE0_API_HOST');
    }

    $payload = json_encode([
        'source_code' => $sourceCode,
        'language_id' => $languageId,
        'stdin' => $stdin,
        'cpu_time_limit' => 5,
    ]);

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $raw = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($raw === false || $status < 200 || $status >= 300) {
        throw new RuntimeException('Judge0 request failed: ' . ($err ?: "HTTP {$status}"));
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        throw new RuntimeException('Invalid JSON returned by Judge0.');
    }
    return $decoded;
}

function ensureCodingTable(PDO $pdo): void
{
    if (Database::driver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS coding_submissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                challenge_id TEXT NOT NULL,
                language TEXT NOT NULL,
                source_code TEXT NOT NULL,
                status TEXT NOT NULL,
                execution_mode TEXT NOT NULL DEFAULT 'judge0',
                submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
        ");
    }
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($uri === '/api/code/status' && $method === 'GET') {
    jsonSuccess([
        'judge0Configured' => isJudge0Ready(),
        'supportedLanguages' => array_keys(JUDGE0_LANGUAGES),
    ]);
}

if ($uri === '/api/code/progress' && $method === 'GET') {
    $user = requireAuth();
    $pdo = Database::connection();
    ensureCodingTable($pdo);

    $stmt = $pdo->prepare('SELECT challenge_id, language, status, execution_mode, submitted_at FROM coding_submissions WHERE user_id = ? ORDER BY id DESC LIMIT 100');
    $stmt->execute([(int)$user['id']]);
    $rows = $stmt->fetchAll();

    $solved = [];
    foreach ($rows as $r) {
        if ($r['status'] === 'Accepted' && !in_array($r['challenge_id'], $solved, true)) {
            $solved[] = $r['challenge_id'];
        }
    }

    jsonSuccess(['solvedProblems' => $solved, 'submissions' => $rows]);
}

if ($uri === '/api/code/execute' && $method === 'POST') {
    $body = readJsonBody();
    $language = (string)($body['language'] ?? '');
    $sourceCode = (string)($body['sourceCode'] ?? '');
    $stdin = (string)($body['stdin'] ?? '');
    $testCases = $body['testCases'] ?? [];
    $challengeId = (string)($body['challengeId'] ?? '');

    if (!isset(JUDGE0_LANGUAGES[$language])) {
        jsonError('Unsupported programming language.', 400);
    }
    if (trim($sourceCode) === '') {
        jsonError('Source code cannot be empty.', 400);
    }

    $useJudge0 = isJudge0Ready();
    $canLocalRun = in_array($language, ['python', 'javascript'], true);
    if (!$useJudge0 && !$canLocalRun) {
        jsonSuccess([
            'configured' => false,
            'status' => 'Safe Demo Mode',
            'message' => 'Online compilation for C, C++, and Java requires JUDGE0_API_KEY in backend/php/.env. Python and JavaScript run directly.',
        ]);
    }

    $languageId = JUDGE0_LANGUAGES[$language];
    $runOne = static function (string $tcIn) use ($useJudge0, $language, $languageId, $sourceCode): array {
        if ($useJudge0) {
            return callJudge0($sourceCode, $languageId, $tcIn);
        }
        $local = executeLocally($language, $sourceCode, $tcIn);
        if ($local === null) {
            throw new RuntimeException('Local runtime is unavailable for ' . $language . '.');
        }
        return $local;
    };

    try {
        if (is_array($testCases) && count($testCases) > 0) {
            $results = [];
            $overallStatus = 'Accepted';

            foreach ($testCases as $idx => $tc) {
                $tcInput = (string)($tc['input'] ?? '');
                $expected = trim((string)($tc['expectedOutput'] ?? ''));
                $res = $runOne($tcInput);

                $statusId = (int)($res['status']['id'] ?? 0);
                $statusDesc = (string)($res['status']['description'] ?? 'Unknown');
                $stdout = trim((string)($res['stdout'] ?? ''));

                $caseStatus = $statusDesc;
                if ($statusId === 3) {
                    $caseStatus = ($stdout === $expected) ? 'Accepted' : 'Wrong Answer';
                } elseif ($statusId === 6) {
                    $caseStatus = 'Compilation Error';
                } elseif ($statusId === 5) {
                    $caseStatus = 'Time Limit Exceeded';
                } elseif ($statusId >= 7 && $statusId <= 12) {
                    $caseStatus = 'Runtime Error';
                }

                if ($caseStatus !== 'Accepted' && $overallStatus === 'Accepted') {
                    $overallStatus = $caseStatus;
                }

                $results[] = [
                    'caseIndex' => $idx + 1,
                    'input' => $tcInput,
                    'expectedOutput' => $expected,
                    'actualOutput' => $stdout,
                    'stderr' => (string)($res['stderr'] ?? $res['compile_output'] ?? ''),
                    'status' => $caseStatus,
                    'time' => $res['time'] ?? null,
                    'memory' => $res['memory'] ?? null,
                ];

                if ($caseStatus === 'Compilation Error') {
                    break;
                }
            }

            // Persist submission if user has an active session
            $token = extractBearerOrCookieToken();
            if ($token && $challengeId !== '') {
                try {
                    $user = requireAuth();
                    $pdo = Database::connection();
                    ensureCodingTable($pdo);
                    $pdo->prepare("INSERT INTO coding_submissions (user_id, challenge_id, language, source_code, status, execution_mode) VALUES (?, ?, ?, ?, ?, 'judge0')")
                        ->execute([(int)$user['id'], $challengeId, $language, $sourceCode, $overallStatus]);
                } catch (Throwable $ignore) {
                    // ignore if unauthenticated
                }
            }

            jsonSuccess([
                'configured' => true,
                'status' => $overallStatus,
                'results' => $results,
            ]);
        }

        $res = $runOne($stdin);
        $statusId = (int)($res['status']['id'] ?? 0);
        $status = (string)($res['status']['description'] ?? 'Finished');
        if ($statusId === 6) $status = 'Compilation Error';
        elseif ($statusId === 5) $status = 'Time Limit Exceeded';
        elseif ($statusId >= 7 && $statusId <= 12) $status = 'Runtime Error';

        jsonSuccess([
            'configured' => true,
            'status' => $status,
            'stdout' => (string)($res['stdout'] ?? ''),
            'stderr' => (string)($res['stderr'] ?? ''),
            'compileOutput' => (string)($res['compile_output'] ?? ''),
            'time' => $res['time'] ?? null,
            'memory' => $res['memory'] ?? null,
        ]);
    } catch (Throwable $e) {
        jsonError($e->getMessage(), 502);
    }
}

jsonError('Unsupported code endpoint.', 404);
