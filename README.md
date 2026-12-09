# Edupath

EduPath Engineering Student Learning Platform (React + TypeScript + Vite frontend & PHP 8.2 + SQLite local backend).

## Deploy the PHP API to Render

The PHP API is a separate service from the Node API. In Render, create a Docker web service from this repository with root directory `backend/php` and Dockerfile path `Dockerfile`. Set its health check path to `/api/health`.

Configure these environment variables on the PHP service:

- `APP_ENV=production`
- `FRONTEND_ORIGIN=https://edupath-skills.vercel.app`
- `DB_DRIVER=mysql`, plus `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` for a MySQL 8 database
- `JWT_SECRET` to a unique, strong secret
- `ADMIN_BOOTSTRAP_PASSWORD` to a unique password for the initial `admin@edupath.app` account
- `SESSION_COOKIE_SECURE=true`

Initialize the database using `backend/php/database/schema.sql` before serving traffic. Keep database credentials and secrets in Render's environment settings, not in the repository. The development-only default admin password is not seeded in production. Attach persistent storage at `/var/www/html/uploads` if the PHP API needs to retain uploaded files across deploys.

After deployment, set `VITE_PHP_API_URL` in the Vercel project to `https://<php-api-service>.onrender.com/api`, then redeploy the frontend. Keep `VITE_API_URL` pointed at the Node API (not the PHP API). On the Node service, set `CLIENT_URL` to the exact frontend origin, such as `https://edupath-skills.vercel.app`, and redeploy it; comma-separated origins are supported for multiple frontends.
