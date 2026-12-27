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

## Booking, dispatch and diagnosis

- Run `php artisan migrate` against the local development schema to add the dispatch tables. Run `php artisan schedule:work` from `backend` to expire unanswered bookings and notify the customer. Run one scheduler per local instance.
- Configure the deposit percentage in the admin booking settings. After technician approval, the customer can pay the deposit with Stripe Elements in test mode. When both parties confirm the visit is complete, the customer can pay any remaining balance using the same form. The invoice updates after each payment, and settlement uses the booking commission rate.
- Technicians with approved profiles can set service coverage and an approximate business location from Service coverage. Customers grant location access or select a point on the map to find matching technicians. Quick repair also checks the requested service, the budget and available slots.
- Run Ollama locally and download the default vision model with `ollama pull gemma3:4b`. Laravel connects to `http://127.0.0.1:11434` by default. Set `FIXMATE_OLLAMA_URL` and `FIXMATE_OLLAMA_MODEL` in `backend/.env` if your Ollama server or model differs.

## Open the admin dashboard

If the development database has no administrator, run `php artisan fixmate:make-admin admin.seed@servicehub.example` from `backend`. The command prompts for a password. Start both servers and sign in on the React address. The dashboard uses `fixmat2_dev`.

## Seed the Admin walkthrough

From `backend`, run the walkthrough seeder.

```powershell
php artisan db:seed --class=AdminWalkthroughSeeder --no-interaction
```

This optional seeder requires the local `fixmat2_dev` schema and its dedicated account on XAMPP MariaDB at `127.0.0.1:3306`. It adds fictional users, catalog records, and connected service and financial histories. It preserves matching records on rerun, so admin decisions made during a walkthrough remain recorded. The demo users have random passwords. Sign in with the local administrator you created separately.

Walk through pending technician applications, service suggestions, and refunds, or use the existing completed and cancelled bookings to inspect payment and wallet history. The demo catalog labels are available in Arabic and English. Authored bios, notes, and messages render as stored.

## Seed dashboard demo data

After running migrations and creating a local administrator, run these commands from `backend`.

```powershell
php artisan db:seed --class=MarketplaceDemoSeeder --no-interaction
php artisan db:seed --class=DashboardVolumeSeeder --no-interaction
```

`MarketplaceDemoSeeder` prepares demo technicians, offers and working hours. `DashboardVolumeSeeder` uses those offers to add synthetic bookings, quick repair requests, payments, wallet entries, refund requests and notifications for the dashboards. Run it again to verify the demo data without duplicating existing records. Open quick repair requests expire after 15 minutes and can then be found in the request history. In the admin dashboard, open **View all notifications** from the bell to browse and filter the full inbox.

## Image storage

Set `FIXMATE_IMAGE_DRIVER=cloudinary` and `CLOUDINARY_URL` in the FixMate2 backend environment to store newly uploaded catalog, portfolio and profile images in Cloudinary. Keep credentials in the backend environment.

Profile photos use authenticated Cloudinary delivery. FixMate2 checks access before generating a short-lived link. Earlier local images continue to work. Work permits and other private documents use their existing storage, and diagnosis attachments are processed for the current request.

Run `php artisan images:migrate-cloudinary` from the backend to inventory legacy image records. Add `--apply` to upload each local image and check its delivery before updating the database. The command keeps the local originals.

### Stripe test payments

Run php artisan migrate after installing Composer and frontend dependencies. Set STRIPE_SECRET and STRIPE_WEBHOOK_SECRET in backend/.env and VITE_STRIPE_KEY in frontend/.env. Use test keys from the same account. Restart Vite after changing its environment.

With the Stripe CLI authenticated to that test account, run the following alongside Laravel after each restart. Use the signing secret from this listener locally. Never commit keys.

    stripe listen --events payment_intent.amount_capturable_updated,payment_intent.succeeded --forward-to http://127.0.0.1:8000/api/stripe/webhook

Use 4242 4242 4242 4242 with a future expiry and any three-digit CVC. This account processes test charges in USD at a fixed test rate of 0.709 JOD per USD, rounded per payment. Invoices and settlement remain in JOD. Booking refunds are local accounting entries only. Live payments are disabled.
