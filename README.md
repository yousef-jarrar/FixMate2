# FixMate

FixMate is a home maintenance booking application with a Laravel 12 backend and an admin workspace built with React and JavaScript.

## Local setup

- Use PHP 8.2 or later with `pdo_mysql`, Composer, and Node.js with npm or pnpm.
- Configure `.env` from `.env.example` if needed. Generate an application key once for the new environment with `php artisan key:generate`.
- Use the `fixmat2_dev` schema on XAMPP MariaDB at `127.0.0.1:3306`. Laravel connects with the `mysql` driver. Set the dedicated development account credentials in `.env`.
- Use a separate `fixmat2_test` schema. Set its credentials locally in `.env.testing` or through the environment before running database tests. PHPUnit pins the test database name and clears `DB_URL`.
- Use demo records only. The original project's database, uploaded files, credentials, and application key are outside the rebuild.

Install PHP dependencies with `composer install`. The setup scripts leave database migration explicit so the connection can be checked before any schema writes.

## Open the React app

Run Laravel from `backend` with `php artisan serve --host=127.0.0.1 --port=8000`. From `frontend`, install dependencies with `npm install` and run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Open `http://127.0.0.1:5173`.

An active administrator lands at `/admin/dashboard` in React. The sidebar opens the dashboard, bookings, users, technician applications, categories, services, service requests, payments, wallet, cancellations, refunds, reviews, and messages. The admin endpoints return JSON for data and serve protected images and attachments through the authenticated API. The Laravel addresses `/admin/dashboard` and `/AdminDashboard` redirect to the React dashboard.

For a different frontend origin, update `FRONTEND_URL` and include its host and port in `SANCTUM_STATEFUL_DOMAINS` alongside the Laravel host and port. Set `VITE_BACKEND_URL` in the frontend environment if Laravel uses a different URL. Use the same host name for both local servers so the browser can share cookies across the two ports.

## Open the admin dashboard

If the development database has no administrator, run `php artisan fixmate:make-admin admin.seed@servicehub.example` from `backend`. The command prompts for a password. Start both servers and sign in on the React address. The dashboard uses `fixmat2_dev`.

## Seed the Admin walkthrough

From `backend`, run the walkthrough seeder.

```powershell
php artisan db:seed --class=AdminWalkthroughSeeder --no-interaction
```

This optional seeder requires the local `fixmat2_dev` schema and its dedicated account on XAMPP MariaDB at `127.0.0.1:3306`. It adds fictional users, catalog records, and connected service and financial histories. It preserves matching records on rerun, so admin decisions made during a walkthrough remain recorded. The demo users have random passwords. Sign in with the local administrator you created separately.

Walk through pending technician applications, service suggestions, and refunds, or use the existing completed and cancelled bookings to inspect payment and wallet history. The demo catalog labels are available in Arabic and English. Authored bios, notes, and messages render as stored.

## Category and catalog images

Local development stores uploaded images on Laravel's public disk. To use Cloudinary, set `FIXMATE_IMAGE_DRIVER=cloudinary` and configure `CLOUDINARY_URL` locally. Keep credentials in your environment file.
