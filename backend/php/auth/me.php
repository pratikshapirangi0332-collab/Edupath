<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/security.php';

$user = requireAuth();
jsonSuccess($user);
