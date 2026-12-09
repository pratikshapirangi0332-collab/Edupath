<?php
declare(strict_types=1);

require_once __DIR__ . '/middleware/security.php';

applySecurityHeaders();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if (($uri === '/' || $uri === '/api/health') && $method === 'GET') {
    $driver = Database::driver();
    jsonSuccess([
        'service' => 'EduPath PHP 8+ API',
        'status' => 'running',
        'phpVersion' => PHP_VERSION,
        'dbDriver' => $driver,
        'googleOAuthConfigured' => env('GOOGLE_CLIENT_ID') !== '',
        'smtpConfigured' => env('SMTP_HOST') !== '' && env('SMTP_USER') !== '',
        'judge0Configured' => env('JUDGE0_API_URL') !== '' && env('JUDGE0_API_KEY') !== '',
    ], 'EduPath backend is running.');
}

$routes = [
    'POST /api/auth/register' => __DIR__ . '/auth/register.php',
    'POST /api/auth/verify-email' => __DIR__ . '/auth/verify-email.php',
    'POST /api/auth/login' => __DIR__ . '/auth/login.php',
    'POST /api/auth/google' => __DIR__ . '/auth/google.php',
    'POST /api/auth/forgot-password' => __DIR__ . '/auth/forgot-password.php',
    'POST /api/auth/reset-password' => __DIR__ . '/auth/reset-password.php',
    'POST /api/auth/logout' => __DIR__ . '/auth/logout.php',
    'GET /api/auth/me' => __DIR__ . '/auth/me.php',
    'POST /api/admin/login' => __DIR__ . '/admin/login.php',
    'GET /api/code/status' => __DIR__ . '/api/code.php',
    'GET /api/code/progress' => __DIR__ . '/api/code.php',
    'POST /api/code/execute' => __DIR__ . '/api/code.php',
];

$routeKey = "{$method} {$uri}";
if (isset($routes[$routeKey])) {
    require $routes[$routeKey];
    exit;
}

if (str_starts_with($uri, '/api/vtu/')) {
    require __DIR__ . '/api/vtu.php';
    exit;
}

if ($uri === '/api/internships' || str_starts_with($uri, '/api/internships/') || $uri === '/api/admin/internships' || str_starts_with($uri, '/api/admin/internships/')) {
    require __DIR__ . '/api/internships.php';
    exit;
}

if ($uri === '/api/notes' || str_starts_with($uri, '/api/notes/')) {
    require __DIR__ . '/api/notes.php';
    exit;
}

if ($uri === '/api/certificates' || str_starts_with($uri, '/api/certificates/')) {
    require __DIR__ . '/api/certificates.php';
    exit;
}

if ($uri === '/api/notifications' || str_starts_with($uri, '/api/notifications/') || $uri === '/api/users/change-password' || $uri === '/api/users/theme' || $uri === '/api/users/profile' || $uri === '/api/users/progress' || $uri === '/api/users/avatar' || str_starts_with($uri, '/api/users/avatar/')) {
    require __DIR__ . '/api/user_settings.php';
    exit;
}

if ($uri === '/api/courses' || str_starts_with($uri, '/api/courses/') || $uri === '/api/admin/courses' || str_starts_with($uri, '/api/admin/courses/')) {
    require __DIR__ . '/api/courses.php';
    exit;
}

if (str_starts_with($uri, '/api/admin/')) {
    require __DIR__ . '/api/admin.php';
    exit;
}

jsonError("Endpoint not found: {$routeKey}", 404);
