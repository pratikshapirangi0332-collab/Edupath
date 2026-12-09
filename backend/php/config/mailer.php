<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';
require_once __DIR__ . '/database.php';

final class Mailer
{
    public static function smtpUser(): string
    {
        return env('SMTP_USERNAME', '') !== '' ? env('SMTP_USERNAME') : env('SMTP_USER', '');
    }

    public static function smtpPass(): string
    {
        return env('SMTP_PASSWORD', '') !== '' ? env('SMTP_PASSWORD') : env('SMTP_PASS', '');
    }

    public static function smtpFromEmail(): string
    {
        return env('SMTP_FROM_EMAIL', '') !== ''
            ? env('SMTP_FROM_EMAIL')
            : env('SMTP_FROM', 'no-reply@edupath.app');
    }

    public static function isConfigured(): bool
    {
        return env('SMTP_HOST') !== '' && self::smtpUser() !== '' && self::smtpPass() !== '';
    }

    private static function ensureNotificationLogTable(PDO $pdo): void
    {
        if (Database::driver() === 'sqlite') {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS login_notification_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    login_method TEXT NOT NULL,
                    status TEXT NOT NULL,
                    detail TEXT NULL,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
            ");
        } else {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS login_notification_logs (
                    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                    email VARCHAR(190) NOT NULL,
                    login_method VARCHAR(60) NOT NULL,
                    status VARCHAR(32) NOT NULL,
                    detail VARCHAR(255) NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            ");
        }
    }

    private static function logNotificationStatus(string $email, string $method, string $status, string $detail = ''): void
    {
        try {
            $pdo = Database::connection();
            self::ensureNotificationLogTable($pdo);
            $pdo->prepare('INSERT INTO login_notification_logs (email, login_method, status, detail) VALUES (?, ?, ?, ?)')
                ->execute([$email, $method, $status, substr($detail, 0, 250)]);
        } catch (Throwable $e) {
            // Never block authentication on logging error
        }
    }

    private static function isRateLimited(string $email, string $method): bool
    {
        try {
            $pdo = Database::connection();
            self::ensureNotificationLogTable($pdo);
            $stmt = $pdo->prepare(
                "SELECT created_at FROM login_notification_logs WHERE email = ? AND login_method = ? AND status = 'sent' ORDER BY id DESC LIMIT 1"
            );
            $stmt->execute([$email, $method]);
            $last = $stmt->fetchColumn();
            if ($last !== false && (time() - strtotime((string)$last)) < 120) {
                return true;
            }
        } catch (Throwable $e) {
            return false;
        }
        return false;
    }

    /**
     * Reads SMTP multi-line response and verifies expected status prefix.
     */
    private static function smtpExpect($socket, array $allowedCodes): string
    {
        $response = '';
        while (($line = fgets($socket, 515)) !== false) {
            $response .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        $code = (int)substr($response, 0, 3);
        if (!in_array($code, $allowedCodes, true)) {
            throw new RuntimeException('SMTP error: ' . trim($response));
        }
        return $response;
    }

    private static function smtpCmd($socket, string $cmd, array $allowedCodes): string
    {
        fwrite($socket, $cmd . "\r\n");
        return self::smtpExpect($socket, $allowedCodes);
    }

    /**
     * Native PHP 8.2 TLS/STARTTLS SMTP sender fallback when Composer vendor/ is absent.
     */
    private static function sendViaSmtpSocket(
        string $toEmail,
        string $toName,
        string $subject,
        string $htmlBody,
        string $textBody
    ): array {
        $host = env('SMTP_HOST');
        $port = (int)env('SMTP_PORT', '587');
        $user = self::smtpUser();
        $pass = self::smtpPass();
        $fromEmail = self::smtpFromEmail();
        $fromName = env('SMTP_FROM_NAME', 'EduPath Security');

        $remote = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
        $ctx = stream_context_create([
            'ssl' => [
                'verify_peer' => true,
                'verify_peer_name' => true,
            ],
        ]);
        $socket = @stream_socket_client($remote, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $ctx);
        if (!$socket) {
            return ['sent' => false, 'configured' => true, 'message' => "SMTP connection failed: {$errstr} ({$errno})"];
        }

        stream_set_timeout($socket, 10);
        try {
            self::smtpExpect($socket, [220]);
            self::smtpCmd($socket, 'EHLO edupath.local', [250]);

            if ($port !== 465) {
                self::smtpCmd($socket, 'STARTTLS', [220]);
                $cryptoOk = @stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
                if ($cryptoOk !== true) {
                    throw new RuntimeException('Failed to enable STARTTLS encryption.');
                }
                self::smtpCmd($socket, 'EHLO edupath.local', [250]);
            }

            self::smtpCmd($socket, 'AUTH LOGIN', [334]);
            self::smtpCmd($socket, base64_encode($user), [334]);
            self::smtpCmd($socket, base64_encode($pass), [235]);

            self::smtpCmd($socket, "MAIL FROM:<{$fromEmail}>", [250]);
            self::smtpCmd($socket, "RCPT TO:<{$toEmail}>", [250, 251]);
            self::smtpCmd($socket, 'DATA', [354]);

            $boundary = 'edupath_' . bin2hex(random_bytes(8));
            $safeSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
            $safeFrom = str_replace(["\r", "\n"], '', $fromName);
            $safeTo = str_replace(["\r", "\n"], '', $toName);

            $rawMessage = implode("\r\n", [
                "From: {$safeFrom} <{$fromEmail}>",
                "To: {$safeTo} <{$toEmail}>",
                "Subject: {$safeSubject}",
                'MIME-Version: 1.0',
                "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
                '',
                "--{$boundary}",
                'Content-Type: text/plain; charset=UTF-8',
                'Content-Transfer-Encoding: 8bit',
                '',
                $textBody,
                '',
                "--{$boundary}",
                'Content-Type: text/html; charset=UTF-8',
                'Content-Transfer-Encoding: 8bit',
                '',
                $htmlBody,
                '',
                "--{$boundary}--",
                '.',
            ]);

            fwrite($socket, $rawMessage . "\r\n");
            self::smtpExpect($socket, [250]);
            self::smtpCmd($socket, 'QUIT', [221]);
            fclose($socket);

            return ['sent' => true, 'configured' => true, 'message' => 'Email sent via SMTP.'];
        } catch (Throwable $e) {
            @fclose($socket);
            return ['sent' => false, 'configured' => true, 'message' => 'SMTP delivery failed: ' . $e->getMessage()];
        }
    }

    /**
     * Uses PHPMailer if installed via Composer, or falls back to native PHP 8.2 TLS SMTP socket.
     * Never fakes successful delivery if SMTP credentials are missing or fail.
     */
    public static function send(string $toEmail, string $toName, string $subject, string $htmlBody, string $textBody = ''): array
    {
        if (!self::isConfigured()) {
            return [
                'sent' => false,
                'configured' => false,
                'message' => 'SMTP credentials are not configured in backend/php/.env.',
            ];
        }

        if ($textBody === '') {
            $textBody = trim(strip_tags(str_replace(['<br/>', '<br>', '</p>'], "\n", $htmlBody)));
        }

        $autoload = __DIR__ . '/../vendor/autoload.php';
        if (is_file($autoload)) {
            require_once $autoload;
            if (class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
                try {
                    $mailClass = 'PHPMailer\\PHPMailer\\PHPMailer';
                    $mail = new $mailClass(true);
                    $mail->isSMTP();
                    $mail->Host = env('SMTP_HOST');
                    $mail->SMTPAuth = true;
                    $mail->Username = self::smtpUser();
                    $mail->Password = self::smtpPass();
                    $mail->SMTPSecure = env('SMTP_PORT', '587') === '465' ? 'ssl' : 'tls';
                    $mail->Port = (int)env('SMTP_PORT', '587');
                    $mail->Timeout = 8;

                    $mail->setFrom(self::smtpFromEmail(), env('SMTP_FROM_NAME', 'EduPath Security'));
                    $mail->addAddress($toEmail, $toName);
                    $mail->isHTML(true);
                    $mail->Subject = $subject;
                    $mail->Body = $htmlBody;
                    $mail->AltBody = $textBody;
                    $mail->send();

                    return ['sent' => true, 'configured' => true, 'message' => 'Email sent via PHPMailer.'];
                } catch (Throwable $e) {
                    return ['sent' => false, 'configured' => true, 'message' => 'PHPMailer delivery failed: ' . $e->getMessage()];
                }
            }
        }

        return self::sendViaSmtpSocket($toEmail, $toName, $subject, $htmlBody, $textBody);
    }

    /**
     * Sends a login notification email ONLY after successful authentication.
     */
    public static function sendLoginNotification(string $toEmail, string $toName, string $loginMethod = 'Email & Password'): array
    {
        $cleanEmail = strtolower(trim($toEmail));
        if ($cleanEmail === '') {
            return ['sent' => false, 'configured' => self::isConfigured(), 'message' => 'Missing verified email.'];
        }

        if (self::isRateLimited($cleanEmail, $loginMethod)) {
            self::logNotificationStatus($cleanEmail, $loginMethod, 'rate_limited', 'Duplicate alert suppressed within cooldown window.');
            return ['sent' => false, 'configured' => self::isConfigured(), 'rateLimited' => true, 'message' => 'Login alert rate-limited.'];
        }

        if (!self::isConfigured()) {
            self::logNotificationStatus($cleanEmail, $loginMethod, 'skipped_unconfigured', 'SMTP not configured in backend/php/.env');
            return ['sent' => false, 'configured' => false, 'message' => 'SMTP not configured.'];
        }

        $tz = new DateTimeZone('Asia/Kolkata');
        $now = new DateTimeImmutable('now', $tz);
        $loginDate = $now->format('d M Y');
        $loginTime = $now->format('h:i A T');
        $device = substr(trim((string)($_SERVER['HTTP_USER_AGENT'] ?? 'Web Browser')), 0, 140);

        $safeName = htmlspecialchars($toName !== '' ? $toName : 'Student', ENT_QUOTES, 'UTF-8');
        $safeEmail = htmlspecialchars($cleanEmail, ENT_QUOTES, 'UTF-8');
        $safeMethod = htmlspecialchars($loginMethod, ENT_QUOTES, 'UTF-8');
        $safeDevice = htmlspecialchars($device, ENT_QUOTES, 'UTF-8');

        $subject = 'New login to your EduPath account';
        $textBody = implode("\n", [
            "Hello " . ($toName !== '' ? $toName : 'Student') . ",",
            "",
            "A new login to your EduPath account was detected.",
            "",
            "Account: {$cleanEmail}",
            "Login method: {$loginMethod}",
            "Date: {$loginDate}",
            "Time: {$loginTime}",
            "Device: {$device}",
            "",
            "If this was you, no action is required.",
            "If you do not recognize this activity, please secure your Google account and contact EduPath support.",
            "",
            "Regards,",
            "EduPath Security Team",
        ]);

        $htmlBody = "
            <div style=\"font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;\">
              <p>Hello {$safeName},</p>
              <p>A new login to your EduPath account was detected.</p>
              <p>
                <strong>Account:</strong> {$safeEmail}<br/>
                <strong>Login method:</strong> {$safeMethod}<br/>
                <strong>Date:</strong> {$loginDate}<br/>
                <strong>Time:</strong> {$loginTime}<br/>
                <strong>Device:</strong> {$safeDevice}
              </p>
              <p>If this was you, no action is required.</p>
              <p>If you do not recognize this activity, please secure your Google account and contact EduPath support.</p>
              <p>Regards,<br/>EduPath Security Team</p>
            </div>
        ";

        $res = self::send($cleanEmail, $toName, $subject, $htmlBody, $textBody);
        self::logNotificationStatus(
            $cleanEmail,
            $loginMethod,
            !empty($res['sent']) ? 'sent' : 'failed',
            (string)($res['message'] ?? '')
        );

        return $res;
    }
}
