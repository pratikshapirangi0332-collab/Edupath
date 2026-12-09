<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';

final class Database
{
    private static ?PDO $pdo = null;
    private static string $driverUsed = 'mysql';

    public static function connection(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $driver = env('DB_DRIVER', 'mysql');
        $host = env('DB_HOST', '127.0.0.1');
        $port = env('DB_PORT', '3306');
        $dbName = env('DB_NAME', 'edupath');
        $user = env('DB_USER', 'root');
        $pass = env('DB_PASS', '');

        if ($driver === 'mysql') {
            try {
                $dsn = "mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4";
                self::$pdo = new PDO($dsn, $user, $pass, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]);
                self::$driverUsed = 'mysql';
                self::seedDefaultUsers(self::$pdo);
                return self::$pdo;
            } catch (PDOException $e) {
                // Fall back to local SQLite PDO only in development when MySQL database hasn't been initialized yet
                if (env('APP_ENV', 'development') !== 'development') {
                    throw $e;
                }
            }
        }

        $sqlitePath = __DIR__ . '/../database/edupath_local.sqlite';
        self::$pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        self::$pdo->exec('PRAGMA foreign_keys = ON;');
        self::$driverUsed = 'sqlite';
        self::ensureSqliteSchema(self::$pdo);
        return self::$pdo;
    }

    public static function driver(): string
    {
        self::connection();
        return self::$driverUsed;
    }

    private static function ensureSqliteSchema(PDO $pdo): void
    {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NULL,
                google_sub TEXT NULL UNIQUE,
                auth_provider TEXT NOT NULL DEFAULT 'email',
                role TEXT NOT NULL DEFAULT 'STUDENT',
                email_verified_at TEXT NULL,
                profile_photo TEXT NULL,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS student_profiles (
                user_id INTEGER PRIMARY KEY,
                usn TEXT NOT NULL UNIQUE,
                college TEXT NOT NULL,
                branch TEXT NOT NULL,
                semester INTEGER NOT NULL DEFAULT 1,
                graduation_year INTEGER NOT NULL DEFAULT 2027,
                phone TEXT NULL,
                bio TEXT NULL,
                skills_json TEXT NULL,
                theme_preference TEXT NOT NULL DEFAULT 'dark',
                notify_email INTEGER NOT NULL DEFAULT 1,
                notify_in_app INTEGER NOT NULL DEFAULT 1,
                learning_streak INTEGER NOT NULL DEFAULT 1,
                total_points INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS email_verifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                otp_hash TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                used_at TEXT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS password_resets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                expires_at TEXT NOT NULL,
                used_at TEXT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS auth_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                user_agent TEXT NULL,
                ip_address TEXT NULL,
                expires_at TEXT NOT NULL,
                revoked_at TEXT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS login_rate_limits (
                rate_key TEXT PRIMARY KEY,
                attempts INTEGER NOT NULL DEFAULT 0,
                locked_until TEXT NULL,
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                type TEXT NOT NULL DEFAULT 'info',
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        ");

        self::seedDefaultUsers($pdo);
    }

    private static function seedDefaultUsers(PDO $pdo): void
    {
        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $stmt->execute([':email' => 'admin@edupath.app']);
        if (!$stmt->fetch()) {
            $bootstrapPassword = env('ADMIN_BOOTSTRAP_PASSWORD');
            if ($bootstrapPassword === '') {
                if (env('APP_ENV', 'development') !== 'development') {
                    return;
                }
                $bootstrapPassword = 'Admin123';
            }

            $adminHash = password_hash($bootstrapPassword, PASSWORD_BCRYPT, ['cost' => 10]);
            $pdo->prepare("INSERT INTO users (name, email, password_hash, role, email_verified_at) VALUES (?, ?, ?, 'ADMIN', CURRENT_TIMESTAMP)")
                ->execute(['EduPath Admin', 'admin@edupath.app', $adminHash]);
            $adminId = (int)$pdo->lastInsertId();
            $pdo->prepare("INSERT INTO student_profiles (user_id, usn, college, branch, semester, graduation_year, bio) VALUES (?, ?, ?, ?, ?, ?, ?)")
                ->execute([$adminId, 'ADMIN001', 'EduPath Platform', 'CSE', 8, 2026, 'Platform Administrator']);
        }
    }
}
