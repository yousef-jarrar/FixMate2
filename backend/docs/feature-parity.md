# FixMate feature parity

Original source: `C:\xampp\htdocs\Laravel_project\FixMate`. Replacement: `C:\xampp\htdocs\Laravel_project\fixmat2`.

The rebuild uses Laravel 12, Blade, JavaScript, Sanctum and MySQL. The existing Arabic/English screens and interactions are the design baseline. Improve usability and accessibility as each page is rebuilt. Development starts with demo data. Keep source database records, uploads, credentials and application keys outside the replacement.

The original application reported Laravel 12.73.0 and registered 176 routes, including framework and vendor routes. Route registration and scheduler definitions were inspected. The configured source database was absent, so reported behavior below comes from source and test definitions. A listed test is verification to perform unless its result is recorded here.

| Existing capability | Current evidence | Roles and business rules | Replacement location | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| Admin booking list | `AdminBookingPages`, `BookingListRequest`, `admin.bookings.index`, `api.admin.bookings.index` | Active admin. Search by booking ID, names or service, filter status and dates, show latest 30 across two pages of 15, full history or archive. | Admin web and API booking controllers, shared Eloquent query and Blade | `AdminBookingListTest`, live session and CSRF requests, Chromium filtering and layouts | Verified on `fixmat2_test` |
| Admin booking details and archive | `AdminBookingController`, `bookings/show.blade.php` | Active admin. Show archived records, payment, dispute and cancellation history. Archive retains related financial records. | Admin booking controller, policy, booking model and Blade | Details, soft archive, payment retention, missing records and access checks passed. The refund-management link is available. | Booking screen verified on `fixmat2_test` |
| Booking deposit setting | `BookingDepositSettings`, `UpdateBookingDepositRequest` | Active admin sets the percentage. New bookings snapshot the setting. Historical amounts are preserved. | Admin booking settings endpoint and Eloquent model | Web POST, API PUT, range validation and unchanged historical amounts passed. Checkout reads the setting when rebuilt. | Admin setting verified on `fixmat2_test` |
| Admin overview and activity | `AdminDashboardController`, `public/js/admin/dashboard.js` | Active admin sees KPIs, charts, JOD totals, recent reviews and refunds. Dialog pagination skips previewed records. | `DashboardOverview`, dashboard web/API controllers, shared activity markup and dialog script | `AdminDashboardTest`, live HTTP and desktop/mobile Chromium, including scroll pagination | Verified on `fixmat2_test` |
| Admin users | `AdminUsersController`, `users.js` | Active admin searches, filters, changes status and deletes eligible users. Self-disable and administrator deletion restrictions. | `UserDirectory`, `UserAccountActions`, web/API controllers and shared admin confirmation | `AdminUsersTest`, live Chromium and CSRF verification | Verified on `fixmat2_test` |
| Technician onboarding review | `AdminVendorApplicationController` | Active admin filters and reviews requests, accesses private permits and approves or rejects applications. Approval promotes eligible applicant. | `TechnicianApplicationList`, `ReviewTechnicianApplication`, shared admin UI and private downloads | `AdminTechnicianApplicationsTest` and live Chromium | Verified on `fixmat2_test` |
| Admin categories | `CategoryController`, `categories.js` | Active admin creates, edits, searches and archives categories with images. Active counts exclude inactive services. | Category web/API controllers, shared admin forms, category images and active-name constraint | `AdminCategoryManagementTest`, MariaDB migration and Chromium | Verified on `fixmat2_test` |
| Admin service catalog | `AdminServicesController`, `services.js` | Active admin creates, edits, toggles and archives services and manages images. Search supports name, description and category. | ServiceCatalog | Multipart create/edit and image response, search and filters, repeated status updates, archive retention | Verified on `fixmat2_test` |
| Admin review of offers and suggestions | `AdminServiceApprovalController` | Active admin decides pending requests and communicates rejection reason. Existing catalog offers can publish directly. | ServiceSuggestions | Approval and rejection, linked service and offer, reason validation, one notification, archived-category guard | Verified on `fixmat2_test` |
| Admin cancellation records | `AdminCancellationController` | Active admin sees cancellation history and recorded amounts. Review deletion behavior against financial history. | CancellationHistory | Cancellation-only records and amounts, booking navigation, archive and payment retention | Verified on `fixmat2_test` |
| Admin disputes and refunds | `AdminRefundsController`, `refunds.js` | Active admin filters and decides requests, views private evidence and applies booking, payment and ledger changes. | RefundReview and PrivateDocuments | Four decision paths, exact payments and ledger entries, repeat decisions and private evidence | Verified on `fixmat2_test` |
| Admin payments and wallet | `AdminPaymentController`, `AdminDashboardController::wallet` | Active admin filters and sees deposit, balance, linked bookings and wallet movements, including archived bookings. | PaymentPages and WalletHistory | Search and payment filters, balance and ledger detail, archived booking links, wallet pagination | Verified on `fixmat2_test` |
| Admin ratings moderation | `AdminReviewController` | Active admin can show, hide or delete a review, with confirmation in the UI. | ReviewModeration | Show and hide, repeat update, cancel and confirm deletion, active admin guard | Verified on `fixmat2_test` |
| Admin contact inbox | `AdminMessageController` | Active admin lists, searches, opens and marks messages reviewed. Includes repeat-review feedback. | MessagePages and ContactMessage | Search, status filters, private details, reviewed timestamp, repeat-review feedback | Verified on `fixmat2_test` |
| Public site and navigation | `HomeController`, site and navigation Blade components | Visitors browse home, categories, service offers, technicians, FAQ, about, how it works and contact. Preserve legacy redirects, Arabic/English switch and theme preference. | Public and catalog web routes, shared Blade | `RouteIntegrityTest`, language, navigation, filters and redirects | Pending |
| Public marketplace search and details | `MarketController`, catalog Blade | Visitors browse publicly visible offers and reviews. Search, filters, sorting, pagination and booking availability are linked to the selected offer. | Marketplace query and detail controller | Search by technician, listing guards, filters and availability | Pending |
| Authentication and account access | `routes/web.php`, `Auth` controllers, `ActiveAdmin`, `ActiveVendor`, `User` | Registration, role redirects, remember me, logout, password reset and suspended-account blocking. Preserve intended redirects after guest entry points. | Laravel session authentication, dedicated requests and Blade, Sanctum for APIs | `UiAuthenticationTest` plus CSRF and credential lifecycle checks | Pending |
| Account profiles and images | `AccountDetailsController`, `AccountPictureController`, `AccountHistory`, `UserPublicProfileController` | Users edit own details, settings and photo. Profiles expose eligible public fields and scoped booking/payment history. | Account controllers, policies and Blade | Ownership, private images, profile tabs and history | Pending |
| Customer dashboard and favorites | `Customer/ProfileController`, `FavoriteController` | Authenticated users see scoped dashboard, bookings, reviews and favorites. Favorite toggle affects only the actor. | Customer workspace and favorites action | Dashboard scoping, toggle and duplicate checks | Pending |
| Contact and notifications | `ProfileController::sendMessage`, `NotificationController` | Authenticated sender can submit rate-limited messages and see history. Notification read applies to owner. | Contact request, notification controller and policies | Guest denial, throttling, ownership and read status | Pending |
| Technician application | `VendorApplicationController`, `RegisterController`, `VendorProfile` | Guests can open application and register. Eligible account submits once. Jordanian ID is encrypted. Other applicants need applicable permit details. | Application request/action, encrypted cast and private storage | `VendorApplicationTest`, registration variants and false privileged fields | Pending |
| Technician workspace and public profile | `VendorPagesController`, vendor profile templates | Active technician sees own dashboard and private tabs. Visitors see eligible public profile, offers, reviews and portfolio. Preserve old links. | Vendor workspace and public profiles | `VendorWorkspaceTest`, visibility and scoped chart | Pending |
| Technician offers and portfolio | `VendorServiceRequestController`, `PortfolioController` | Active technician creates, updates and archives own offers/projects. Images follow ownership, visibility and limits. | Vendor offer and portfolio actions, policies and storage | Images, eight-image limit, cross-account denial and old links | Pending |
| Technician availability and coverage | `VendorAvailabilityController`, `BookingSchedule`, `JordanAreas` | Active technician manages own recurring slots and service areas. Customer selects visit area and available schedule. Avoid overlaps and enforce location visibility. | Availability and scheduling actions and booking query | Overlap, ownership, past/future availability and area checks | Pending |
| Booking lifecycle | `BookingProfileController`, `Vendor/BookingController`, `BookingCompletionController`, `Booking` | Customer requests an available slot. Assigned technician decides and progresses booking. Owner or assigned technician actions follow status, time and cancellation rules. Completion can trigger eligible dispute or review. | Booking policies, lifecycle actions and role controllers | `SiteAuditRegressionTest`, per-transition authorization, retries and concurrent scheduling | Pending |
| Demo checkout and invoice | `PaymentController`, checkout/invoice Blade, `Payment` | Customer pays demo deposit and balance when eligible. Invoice access is scoped, including archived bookings. Never persist actual payment card details. | Booking payment actions and invoice policy | Expiration, duplicate payment, history and invoice access | Pending |
| Technician wallet and ratings | `VendorWalletController`, `VendorReviewController` | Active technician sees own ledger and may rate the assigned customer after eligible completion. Supports editing and archiving/rerating per current rules. | Vendor ledger and review policies/actions | `VendorWorkspaceTest`, eligibility and isolation | Pending |
| Booking expiry and wallet settlement | `routes/console.php`, `VendorSettlement`, `VendorFinancialObserver` | Every minute, expire eligible unpaid bookings and release paid undisputed earnings after the hold. Preserve notification and ledger side effects. | Artisan commands/scheduler, settlement action and observer | Both schedules listed in source. Execution, retries and financial invariants pending | Pending |
| Maintenance diagnosis | `FixMateDiagnosisController`, `POST /fixmate/diagnosis`, diagnosis UI | Authenticated, throttled text/image diagnosis via Ollama. Returns advice, estimated costs and matching local offers. | Diagnosis request, controller and Ollama client | `VendorWorkspaceTest`, timeout, malformed response, limits and login | Pending |
| Media and private documents | `SiteImages`, `AccountPhoto`, `VendorOfferImage`, download controllers | Local and Cloudinary image providers. Scope avatars, permits and dispute evidence to the appropriate visibility and clean up failed replacements. | Image storage and record policies | Local storage checks, sandbox Cloudinary checks and failure cleanup | Pending |
| Shared API response behavior | `routes/api.php`, `AdminPageResponse`, `public/js/admin/api.js`, Sanctum | Preserve route names and methods, CSRF for browser sessions, role guards, JSON data and HTML fragments, and error and cache headers where clients rely on them. | Admin API controllers, shared Blade and explicit response composition | Route parity, browser stateful CSRF and unauthenticated/forbidden responses | Pending |
| Schema and demo fixtures | `database/migrations`, `database/schema/mysql-schema.sql`, standard and presentation seeders | Eloquent writes against MySQL, consistent foreign keys and financial history, independent development and test schemas. Seed demo fixtures for all roles. | Migrations, models, factories and seeders | XAMPP MariaDB migrations from empty passed for both schemas. Repeatable seed and workflow checks remain. | Migrations verified |

## Corrections to verify during implementation

- Replace raw booking deposit settings persistence with Eloquent. Keep the existing percentage, singleton settings row and atomic update behavior.
- Apply password strength rules at creation and reset. Login must verify valid stored credentials so demo passwords and any imported hash format can be treated deliberately. Guard demo credentials and fixtures by environment.
- Keep private documents and encrypted identifiers out of public payloads. Review cascade effects and deletion as each admin mutation is rebuilt.
- Confirm the legacy Gemini diagnosis controller's disposition. It exists in the source tree without a registered route or frontend reference found. Active diagnosis routes use Ollama.

## Build order

1. Establish Laravel and MySQL configuration. Add authentication and layout pieces needed for the first protected screen.
2. Rebuild the admin booking list first, then details, archive and deposit setting. Continue through the admin workflow guide.
3. Complete shared account, customer, technician, marketplace and booking flows, then external media and diagnosis checks and background processing.
4. Rehearse development setup from empty with demo records, verify all routes and report unresolved contracts before any cutover.

## Foundation verification

- The replacement scaffold runs Laravel 12.74.0 on PHP 8.2.12. Composer metadata validation, the two scaffold smoke tests and the initial Pint check passed.
- The original PHP migration history is preserved byte for byte and passed PHP syntax checks. Laravel's new database queue migration remains available for the configured queue driver. The source schema dump was generated by MariaDB. The bundled XAMPP client rejects the first line of that dump. The replacement uses the PHP migration chain to initialize empty schemas.
- The source database named by the application was unavailable. The replacement uses the Laravel `mysql` connection with XAMPP MariaDB 10.4.32, as requested. All 39 migrations ran successfully from empty development and test schemas. Each schema uses its own non-root account.
- The original booking management and authentication baseline passed 11 tests and 137 assertions against the isolated test schema. The baseline ran from a temporary source copy using the original PHP migrations in place of the incompatible dump. The original project folder and database were left untouched.

## Demo seeder and database constraints

- The user factory and demo customer seeder write FixMate's user fields. The local and testing seeder can be rerun and preserves edits to the demo account. Broader demo fixtures still need to be ported with their workflows.
- MariaDB now enforces deposit percentages from 1 through 100 and requires recurring availability to end after it starts. Both migrations were applied, rolled back and reapplied in `fixmat2_test` before being applied to `fixmat2_dev`.
- The replacement suite passed 10 tests and 24 assertions on `fixmat2_test`. Both databases have 41 applied migrations. Development data was not seeded during verification.

## Admin booking delivery

- Web and API controllers handle the original booking and deposit routes. `AdminBookingPages` supplies the shared search, pagination and detail data. `BookingSetting` persists the deposit percentage through Eloquent.
- The reused booking templates and styles keep the original table, filters, archive and deposit controls. The layout links to available screens. The minimal sign-in supports active administrators, with session and Sanctum authentication and CSRF protection for browser requests.
- The full suite passed 17 tests and 125 assertions on `fixmat2_test`. Live HTTP verified sign-in, logout, locale switching, stateful API access and CSRF rejection. Chromium verified desktop and mobile layout, AJAX searching, full history, archive navigation and dark mode. The browser fixture was removed afterward.

## Admin overview delivery

- `/admin/dashboard` and `/AdminDashboard` serve the original overview. `DashboardOverview` prepares the six metrics, both charts, and recent activity for the Blade and API responses. The overview is the admin sign-in destination.
- Bookings and the overview share the admin layout, navigation, and dialog script. Both feeds share one paginated activity response and item template. Metric links appear as their destination screens are added.
- The suite passed 20 tests and 209 assertions on `fixmat2_test`. Chromium verified the authenticated API, CSRF rejection, scrolling in both activity dialogs, the existing booking archive confirmation, mobile navigation, dark mode, and sign-out. The browser fixtures were removed after the run.

## Admin users delivery

- `/admin/Users` preserves name and email search, role, gender and status filters, newest-first pagination with five rows, account links, status actions and the existing deletion safeguards. The account link shows contact information to active admins. Active vendors can view the profile without those details. The profile uses initials until account photo handling is rebuilt.
- Bookings, users and overview share API response formatting. Booking archive, status changes and account deletion share one native confirmation component and the admin dialog script. The obsolete archive-only template and unused modal styles were removed.
- Deletion still blocks self-deletion and deletion of administrator accounts. It detaches service suggestions and follows the existing foreign-key cascades for eligible accounts. The MariaDB schema requires no changes for this page.
- All 24 tests and 297 assertions passed on `fixmat2_test`. Chromium verified AJAX filtering, CSRF rejection, status changes, account profile, cancel and confirm for deletion, mobile controls, and the shared booking archive dialog using disposable fixtures.

## Technician onboarding delivery

- The original list paths and API contract preserve pending-first ordering, five applications per page, and filters for status, trade, experience, submission date, and permit expiry. The existing two-step review leads to the shared confirmation dialog.
- Active admins can download existing permits from private storage. Approval requires an attestation and the applicable identity or current permit. The decision, role change, and notification are transactional. Repeated decisions cannot issue a second notification.
- The feature reuses the admin layout, response helper, pagination, and dialog script. Legacy table-only onboarding styles were removed. No schema migration was needed.
- The suite passed 29 tests and 381 assertions on `fixmat2_test`. Chromium verified interactive filtering, both review steps, private downloads, CSRF rejection, both decision paths, and the mobile layout. Browser fixtures were removed afterward.

## Admin progress

All 17 steps in the original Admin workflow are verified. The replacement runs Laravel 12.74.0 and uses XAMPP MariaDB 10.4.32 through Laravel's mysql driver. PDO confirmed fixmat2_test and fixmat2_dev with distinct schema-scoped accounts. INFORMATION_SCHEMA.SCHEMA_PRIVILEGES showed that each account had access to its own application schema only. Integration tests and browser mutations used fixmat2_test. Admin steps 10–17 required no migration.

| Step | Workflow | Verification on fixmat2_test |
| --- | --- | --- |
| 01 | Booking list | AdminBookingListTest and Chromium covered search, dates and status, the latest 30, full history and archive filters. |
| 02 | Booking details and archive | Booking tests and Chromium covered details, confirmation, archived links and retained payments. |
| 03 | Deposit setting | Booking tests exercised the web and API endpoints, percentage bounds and preserved historical booking amounts. |
| 04 | Dashboard overview | AdminDashboardTest and Chromium covered KPI totals, charts, JOD amounts and mobile layout. |
| 05 | Latest reviews | Dashboard tests and Chromium covered both preview rows and loading additional reviews without duplicates. |
| 06 | Latest refunds | Dashboard tests and Chromium covered both preview rows, labels and dialog pagination. |
| 07 | Users | AdminUsersTest and Chromium covered filtering, profiles, status, confirmation and administrator/self-action restrictions. |
| 08 | Technician onboarding | AdminTechnicianApplicationsTest and Chromium covered screening filters, identity and permit checks, protected downloads and both decision paths. |
| 09 | Categories | AdminCategoryManagementTest, the MariaDB migration and Chromium covered multipart forms, active counts, name uniqueness and archival with retained service links. |
| 10 | Service catalog | AdminRemainingWorkflowsTest and Chromium covered name, description and category search, multipart save, image serving, repeatable visibility updates and archival with linked offers retained. |
| 11 | Offer approvals | Integration tests covered approval, rejection, reason storage, archived category rejection and retry guards. Chromium confirmed the rejection dialog submits the reason. |
| 12 | Cancellations | Integration tests and Chromium covered amounts, cancellation-only results and linked booking details. The archive endpoint preserved payment history. |
| 13 | Refunds | Integration tests covered acceptance and rejection for standard and no-show requests, duplicate and existing-settlement guards and protected evidence. A 25 JOD deposit yielded a 17.50 JOD standard refund and 3.75 JOD vendor share, a 21.25 JOD vendor payout after standard rejection, or a 25 JOD refund for accepted no-show. Chromium verified evidence download and the confirmation flow. |
| 14 | Payments | Integration tests and Chromium covered AJAX search, payment filters, balance, linked ledger and details for an archived booking. |
| 15 | Wallet | Integration tests covered ordering, 15-row pagination and archived booking links. Chromium verified that a reviewed refund produced a visible ledger entry. |
| 16 | Reviews | Integration tests and Chromium covered visibility changes, access controls and cancel/confirm before deleting a review. |
| 17 | Contact messages | Integration tests covered filtering and repeated-review feedback with a stable timestamp. Chromium confirmed details and marking a message reviewed. |

The final suite ran 46 tests and 680 assertions with PHP 8.2.12. The final Chromium run exercised the eight added workflow screens on desktop and checked all eight at a 390px viewport. Local uploads passed. Live Cloudinary uses an optional configured provider and needs sandbox credentials for a live check. Marketplace review visibility and real payment processing are outside the Admin milestone.

## Admin categories delivery

- The original category list, search and pagination, active service counts, create/edit form, and archive confirmation share the admin layout and JavaScript. The category API still returns the original paginator fields and results fragment.
- The MariaDB active-name constraint prevents duplicate active names and allows reuse after archiving. It was applied in `fixmat2_test` before `fixmat2_dev`. Archiving retains the category, image, and linked services and bookings.
- The complete suite passed 33 tests and 432 assertions on XAMPP MariaDB 10.4.32. Chromium verified multipart uploads, edit, image response, AJAX search, cancel and confirm for archival, and mobile layout. Local image storage was tested. Live Cloudinary verification requires sandbox credentials.

## Admin localization and compact layout

The Admin layout respects the session locale on normal pages and Sanctum responses. Filters, labels, statuses, dialogs, pagination, and validation messages use the selected language. Demo catalog labels can be found using the displayed English wording or the stored Arabic wording. Authored notes, reviews, and contact messages retain their original text.

AdminLocaleTest covers switching on a filtered URL, localized API fragments and validation, populated details, and searches by both names. The full suite passed 49 tests and 726 assertions on fixmat2_test. The Users comparison at browser zoom 100% measured a desktop table row reduction from 69 to 48 CSS pixels and a mobile filter panel reduction from 421 to 266 CSS pixels. Chromium also verified 19 Admin and linked views at 1440 × 900 and 390 × 844 in both locales. The browser run covered both switch directions, locale persistence after refresh and navigation, AJAX user and payment filters, and the user, refund, and service editor dialogs. The browser fixtures were removed after verification.

## Admin walkthrough data

Run `php artisan db:seed --class=AdminWalkthroughSeeder --no-interaction` from FixMat2. The seed checks the local environment, effective schema, schema-scoped account, and XAMPP MariaDB connection. It uses fictional identities and simulated payments, suppresses model events, and adds one private sample evidence file.

Two reruns on fixmat2_dev left the demo records and dashboard totals identical. The demo includes nine users, five technician applications, four categories, five services and offers, 12 bookings, eight payments, three refunds, four wallet entries, two reviews, and four contact messages. The dashboard showed 150.00 JOD in recorded paid amounts. The payments screen aggregate was 32.50 JOD refunded, and the demo wallet entries totaled 120.75 JOD. Checks reconciled deposits, balances, cancellations, refund decisions, and wallet ownership.
