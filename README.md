<h1 align="center">Tekram · تِكرَم</h1>

<p align="center"><strong>Home maintenance in Jordan</strong><br>
Book a local technician, request an urgent repair or get help identifying a problem from a photo.</p>

<p align="center">
  <a href="#how-booking-works">Booking</a> ·
  <a href="#design-archive">Designs</a> ·
  <a href="#local-setup">Run locally</a> ·
  <a href="#integrations">Integrations</a> ·
  <a href="#code-map">Code map</a> ·
  <a href="#testing">Tests</a>
</p>

[![Tekram home page in Arabic on desktop and mobile](./docs/tekram-preview.png)](https://raw.githubusercontent.com/yousef-jarrar/FixMate2/main/docs/tekram-preview.png)

Tekram supports Arabic and English. Customers, technicians and administrators use the same React application, each with a separate workspace. Laravel handles scheduling, access control and payment records.

## How booking works

| | Scheduled visit | Quick repair |
| --- | --- | --- |
| Timing | Choose a day. The first available slot must be at least three hours away. | Request a visit within an hour. |
| Technician | Choose an offer and wait for the technician to accept. | Request one technician or search by service, location and budget. |
| Confirmation | The customer pays a deposit after approval. | The first acceptance secures the booking. Unanswered requests expire after 15 minutes. |

After the visit, the customer and technician confirm that the work is complete. The customer pays any outstanding balance and can download the updated invoice or leave a review.

### Workspaces

| Role | Sign in | What you can do |
| --- | --- | --- |
| Customer | `/login` | Compare offers, track visits, message a technician and view invoices |
| Technician | `/login` | Set working hours and coverage, publish offers, manage visits and track earnings |
| Administrator | `/admin/login` | Review applications and refunds, manage fees and monitor bookings and payouts |

## Design archive

Both collections cover the same **62 pages** on desktop and mobile. Match the page numbers to compare a wireframe with the finished screen.

| ZIP download | Size | Offline gallery | PDF overview |
| --- | ---: | --- | --- |
| [Download Mockups](https://github.com/yousef-jarrar/FixMate2/raw/refs/heads/main/docs/Tekram-Mockups.zip) | 48.9 MiB | `Tekram-Mockups.html` | `Tekram-Mockups.pdf` |
| [Download Wireframes](https://github.com/yousef-jarrar/FixMate2/raw/refs/heads/main/docs/Tekram-Wireframes.zip) | 14.1 MiB | `Tekram-Wireframes.html` | `Tekram-Wireframes.pdf` |

Extract the ZIP and open the HTML file in your browser to search by page name. Each collection includes full-page images grouped by role under `Desktop/` (1366 px) and `Mobile/` (390 px).

## Local setup

Use PHP 8.2 or later with `pdo_mysql`, Composer, MySQL or MariaDB, and Node.js 22.12+ with npm. The commands below use PowerShell and start in the repository root.

### 1. Prepare Laravel

Create a development database named `fixmat2_dev` and a local database user with access to it.

```powershell
cd backend
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `DB_USERNAME` and `DB_PASSWORD` in `backend/.env`. Check that `DB_DATABASE=fixmat2_dev` and that the host and port match your database. Generate the application key **only for a new environment**.

```powershell
if (!(Select-String -Path .env -Pattern "^APP_KEY=.+")) { php artisan key:generate }
php artisan migrate
php artisan fixmate:make-admin admin@example.com
```

The admin command prompts for a password of at least 12 characters with upper- and lowercase letters, a number and a symbol. Use an email address that is not already registered.

### 2. Load sample data (optional)

Run these commands from `backend/` on a local development database. The first creates technicians, services, offers and working hours. The second uses those offers to populate bookings, quick repairs, payments, refunds, wallet entries and notifications.

```powershell
php artisan db:seed --class=MarketplaceDemoSeeder --no-interaction
php artisan db:seed --class=DashboardVolumeSeeder --no-interaction
```

For an admin review walkthrough on a local XAMPP installation using `fixmat2_dev`, run `php artisan db:seed --class=AdminWalkthroughSeeder --no-interaction`. This adds cases such as pending technician applications and refund requests.

### 3. Start the app

Run each row in a separate terminal. Keep one scheduler running to expire unanswered bookings and notify customers.

| Directory | Command |
| --- | --- |
| `backend/` | `php artisan serve --host=127.0.0.1 --port=8000` |
| `backend/` | `php artisan schedule:work` |
| `frontend/` | Run `npm ci` once, then `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort` |

Open [Tekram](http://127.0.0.1:5173) or [admin sign-in](http://127.0.0.1:5173/admin/login). To check the sample data, browse the service catalog and open the admin dashboard.

Use the same hostname for both servers so Laravel Sanctum can share session cookies. If you change ports, update `FRONTEND_URL` and `SANCTUM_STATEFUL_DOMAINS` in `backend/.env` and `VITE_BACKEND_URL` in `frontend/.env.local`. The default API origin is `http://127.0.0.1:8000`. Restart Vite after editing its environment.

## Integrations

Expand a section to configure that feature. Card payments run in Stripe test mode.

<details>
<summary><strong>Stripe payments</strong></summary>

Checkout uses Stripe Elements for the deposit and balance. Use keys from the same Stripe test account. Keep secrets in `backend/.env` and never commit environment files.

1. Set `STRIPE_SECRET` in `backend/.env` and the publishable `VITE_STRIPE_KEY` in `frontend/.env.local`.
2. Sign in to the Stripe CLI and start the webhook listener below. Keep it running during checkout.
3. Copy the listener's signing secret to `STRIPE_WEBHOOK_SECRET` in `backend/.env`. Restart Laravel and Vite.

```powershell
stripe listen --events payment_intent.amount_capturable_updated,payment_intent.succeeded --forward-to http://127.0.0.1:8000/api/stripe/webhook
```

Use card `4242 4242 4242 4242` with a future expiry and any three-digit CVC. Invoices and settlement use JOD. Stripe processes each test payment in USD at a fixed rate of 0.709 JOD per USD, with rounding per payment. Refund decisions update the local ledger only. Live charges are disabled.

</details>

<details>
<summary><strong>Photo and text diagnosis</strong></summary>

Install Ollama, run `ollama pull gemma3:4b` and start the Ollama service. Open `/diagnosis` to try a description or photo. Laravel defaults to `http://127.0.0.1:11434` and `gemma3:4b`. Override these with `FIXMATE_OLLAMA_URL` and `FIXMATE_OLLAMA_MODEL` in `backend/.env`.

</details>

<details>
<summary><strong>Images and private documents</strong></summary>

The example environment uses local storage. To enable Cloudinary, set `FIXMATE_IMAGE_DRIVER=cloudinary` and `CLOUDINARY_URL` in `backend/.env`. Catalog and portfolio images use public delivery. Profile photos use short-lived authenticated links. Work permits remain private, and diagnosis attachments are processed for the current request.

From `backend/`, run `php artisan images:migrate-cloudinary` to inventory existing images. Add `--apply` to upload and verify them before updating their database records. Local originals are retained.

</details>

## Code map

The frontend uses React 19, Redux Toolkit, Axios and Vite. The API uses Laravel 12, Sanctum and MySQL or MariaDB. The repository name and some configuration keys retain the original FixMate name.

| Start here | What it controls |
| --- | --- |
| [AppRoutes.jsx](./frontend/src/AppRoutes.jsx) | Page routes, sign-in redirects and role checks |
| [API clients](./frontend/src/api) | Axios requests grouped by feature |
| [Redux store](./frontend/src/store) | Shared frontend state |
| [Laravel routes](./backend/routes/api.php) | API endpoints and middleware |
| [Database migrations](./backend/database/migrations) | Tables, relationships and constraints |
| [Scheduled tasks](./backend/routes/console.php) | Booking expiry checks |

## Testing

Create a separate `fixmat2_test` database before running Laravel tests. Set its credentials in `backend/.env.testing` or the shell environment. [PHPUnit](./backend/phpunit.xml) forces the test database name and clears `DB_URL`. Tests may rebuild tables.

```powershell
cd backend
php artisan test
cd ../frontend
npm run lint
npm run build
```
