# Ashkan Academy — Stage 71: Node.js 26.15 compatibility and SQLite N-API migration

This release makes Node.js 26.15.0 on Windows x64 the primary development runtime:

- Upgrades `better-sqlite3` to 13.2.x. Version 13 moved the native addon to Node-API (N-API), reducing dependence on a Node-major-specific V8 ABI and providing prebuilt packages for supported platforms.
- Updates the supported Node.js range to 22, 24 and 26; Node.js 26.15.0 is pinned in `.nvmrc` and `.node-version`.
- Updates `npm run doctor` to load the actual SQLite driver and run an in-memory SQLite query before the API starts.
- Updates the Windows setup helper to install dependencies and validate the SQLite driver without instructing users to downgrade Node.js or force a source rebuild.
- Preserves the existing SQLite database file and application data. Dependency replacement does not require deleting `data/`.

## Windows setup with Node.js 26.15.0

```bat
node --version
npm install
npm run doctor
npm run dev
```

Expected doctor output includes `SQLite driver: better-sqlite3 13.x · N-API binding: OK`. If a previous native binary is still being reused, close all Node processes, remove only `node_modules`, then run `npm install` again. Do not delete the `data` directory or your `.sqlite` database.

---

# Ashkan Academy — Stage 70: production observability and health checks

This release adds operational visibility and safer diagnostics:

- Structured JSON logs for API startup, HTTP requests and unhandled application errors.
- Request logs include a correlation ID, method, normalized path, response status and duration; request bodies, query strings, cookies, credentials and tokens are excluded.
- `GET /api/health/live` provides a lightweight liveness check.
- `GET /api/health/ready` verifies the SQLite connection with a real query and returns HTTP 503 when the database is unavailable.
- `GET /api/health` remains available for compatibility and now reports readiness accurately.
- Error responses include the request ID so operators can correlate a client report with the server log.

## Health endpoints

```text
GET http://localhost:3001/api/health/live
GET http://localhost:3001/api/health/ready
```

A healthy readiness response includes `status: "ok"` and `checks.database: "ok"`. Keep health endpoints behind your deployment's network policy if operational metadata should not be public. Logs intentionally avoid personal data and request payloads; forward JSON lines to your preferred centralized log platform in production.

## Runtime note

Stage 71 validates Node.js 26.15.0 as the primary runtime using the N-API-based `better-sqlite3` 13.2.x driver. Node.js 24 and 22 are also supported. Use `npm run doctor` before `npm run dev`.

---

# Ashkan Academy — Stage 69: runtime compatibility and Windows setup

This release improves first-run reliability for Windows and native SQLite setup:

- Adds a runtime doctor (`npm run doctor`) that checks the Node.js version and verifies that the `better-sqlite3` native binding can actually open an in-memory database.
- Runs the doctor before the combined development server and API-only start commands, so SQLite binding failures are explained before Vite starts proxying requests to a stopped API.
- Adds a Windows setup helper at `scripts\setup-windows.bat` to install dependencies, rebuild the SQLite binding for the active Node.js runtime, and run the doctor.
- Stage 71 supersedes the earlier Node.js 22/24-only recommendation and pins Node.js 26.15.0.
- Adds automated tests for runtime version guidance.

## Fix for `Could not locate the bindings file` on Windows

The error means Node cannot load the compiled native SQLite addon. The subsequent Vite `ECONNREFUSED 127.0.0.1:3001` messages happen because the API process exited before it could listen on port 3001. They are a consequence, not a separate Vite configuration problem.

Recommended recovery (Command Prompt):

```bat
node --version
```

For Stage 71, Node.js 26.15.0 is the primary target. In the project directory run:

```bat
npm install
npm run doctor
npm run dev
```

Alternatively, run `scripts\setup-windows.bat` from File Explorer or Command Prompt. Do not delete the `data` directory or the SQLite database; reinstalling dependencies does not require deleting application data.

---

# Ashkan Academy — Stage 32: adaptive HLS video streaming

This release continues the Stage 17 project and adds:

- Locale foundations for Persian (`fa`), English (`en`) and German (`de`), including RTL/LTR switching, locale-aware number/date formatters, and the Persian calendar for Persian dates. The language switcher is wired into the main app shell; course and dashboard copy is not yet fully translated.
- Organization-scoped workspace context and allow-listed settings. Existing employer organizations are isolated by membership checks; this is organization-level tenancy inside one academy instance, not a fully isolated multi-academy SaaS control plane.
- Append-only audit events for authenticated mutating requests on sensitive API areas. Request bodies, passwords, tokens and query strings are deliberately excluded.
- Admin-only paginated audit log endpoint and request correlation IDs (`X-Request-Id`).
- OpenAPI 3.1 JSON at `/api/openapi.json`, including core system, authentication, course, organization and audit endpoints.
- Docker image and Compose setup with persistent SQLite volume and API health check.

## Stage 18 setup

Local Windows PowerShell:
```powershell
npm install
Copy-Item .env.example .env
# Set JWT_SECRET to at least 32 random characters and change ADMIN_PASSWORD.
npm test
npm run build
npm run dev
```

Docker Compose (local HTTP):
```bash
cp .env.example .env
# Set strong JWT_SECRET and ADMIN_PASSWORD values in .env.
docker compose up --build -d
```

For a production HTTPS deployment, set `COOKIE_SECURE=true` and configure `PUBLIC_BASE_URL` to the public HTTPS address before starting the stack. The Compose default is `false` for local HTTP testing only.

Frontend: `http://localhost:4173`  
API health: `http://localhost:3001/api/health`  
OpenAPI: `http://localhost:3001/api/openapi.json`

For production, place a TLS-terminating reverse proxy in front of the web and API services, set `COOKIE_SECURE=true`, set `PUBLIC_BASE_URL` to the public HTTPS origin, use strong unique secrets, and configure backups for the `academy_data` volume. Do not expose the API port publicly unless required by your deployment topology. Stripe/Mollie webhooks require the public HTTPS URL and valid provider credentials.

### New Stage 18 routes

- `GET /api/openapi.json` — OpenAPI 3.1 document.
- `GET /api/organizations/:id/context` — organization context for an authorized member or admin.
- `GET /api/organizations/:id/settings` — read settings for an authorized organization member.
- `PUT /api/organizations/:id/settings` — owner/admin updates allow-listed settings (`locale`, `timezone`, `display_name`, `support_email`).
- `GET /api/admin/audit-logs?limit=50&before=<id>` — admin-only audit log pagination.

Audit events record the actor, method, normalized path, status, resource hint and request ID. They intentionally do not store request bodies or query values. The audit table is not a tamper-proof external compliance ledger; production deployments should ship events to a separately controlled log store and define retention policies.

### Localization scope

The locale utilities format dates with the Persian calendar for `fa` and Gregorian calendars for `en`/`de`. The selector currently changes the document language and direction and persists the selected locale. Full translation of all course, account, admin and dashboard content remains a future localization task. Dates are formatted using the locale utilities where integrated; legacy date strings are not automatically rewritten.

### Test and build status

```bash
npm test
npm run build
```

The repository includes automated Node tests; run the current suite with `npm test`. In the generation environment, the complete test suite and JavaScript syntax checks passed. `npm install` timed out, so the Vite production build and Docker image build could not be executed here. Run both commands in your local environment before production deployment.

---


Stage 4 adds a real SQLite-backed application API, password hashing, cookie-based sessions, role authorization, course administration and student enrolments.

## Requirements
- Node.js 20.19+ (Node.js 22 LTS recommended)
- npm

## Install
```bash
npm install
```

## Configure environment
Copy `.env.example` to `.env` and set:
- `JWT_SECRET`: a unique random secret of at least 32 characters.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: initial administrator credentials. Use a strong private password.
- `COOKIE_SECURE=false` for local HTTP development. Set `true` behind HTTPS in production.
- `DATABASE_PATH`: SQLite file location.
- `OPENAI_API_KEY`: optional; enables generative AI for the assistant.

Never commit `.env`, expose secrets through `VITE_` variables, or share the bootstrap admin password.

## Run (Frontend + Backend together)
```bash
npm run dev
```
This command starts Vite on port 5173 and the Express API on port 3001 together. Keep this terminal open.

Frontend: http://localhost:5173  
API health: http://127.0.0.1:3001/api/health

Alternative separate terminals:
```bash
npm run dev:web
npm run dev:api
```
`npm run dev:all` is an alias for the combined development command.

Registration requires a name, a valid email address, and a password of at least 10 characters. The public form does not use a username field. In local development only, if `JWT_SECRET` is missing, the API generates a temporary in-memory secret so first-run authentication can be tested; sessions will be invalidated after an API restart. Set a persistent secret in `.env` for normal development and always set a strong secret in production.

## Useful API routes
- `POST /api/auth/register` — public registration; always creates a student.
- `POST /api/auth/login` — login and HttpOnly cookie session.
- `POST /api/auth/logout` — clear session.
- `GET /api/auth/me` — current account.
- `GET /api/courses` — published course catalogue.
- `POST /api/courses` — admin/instructor create course.
- `PATCH /api/courses/:id` — admin update course.
- `DELETE /api/courses/:id` — admin delete course.
- `POST /api/enrollments` — student enrolment record (not payment).
- `GET /api/me/enrollments` — current student's enrolments.
- `GET /api/admin/users` — admin-only user listing.
- `PATCH /api/admin/users/:id/role` — admin-only role management.

All authenticated routes use an HttpOnly, SameSite=Lax cookie. Public registration cannot choose an elevated role. Passwords are hashed with bcrypt. Authentication and chat endpoints have rate limits.

## Tests and build
```bash
npm test
npm run build
```

## Stage 4 implementation notes
- SQLite schema and indexes are initialized automatically.
- A small public course catalogue is seeded on first startup.
- An initial administrator is created only when the environment variables are present and the password is at least 12 characters.
- Instructors can create draft/published courses; only admins can update/delete courses or change user roles.
- Student enrolment is an administrative learning record only. No payment is processed.
- AI assistant endpoint from Stage 3 is retained.

## Production hardening still required
Before deployment: HTTPS, secure cookie flag, strict origin/CSRF strategy, email verification, password reset, audit logging, backups, privacy/data retention policy, monitoring, payment integration and integration tests. Do not use the development bootstrap credentials in production.

## Stage 5 — Learning dashboards and lesson progress

Stage 5 extends the Stage 4 SQLite/authentication foundation with role-aware dashboards:

- Student dashboard: enrolled courses, lesson completion totals, course progress, and a lesson checklist.
- Instructor dashboard: assigned course and enrollment summaries, lesson listing, adding lessons, and deleting lessons (only for courses owned by that instructor).
- Admin dashboard: academy-wide user/course/enrollment KPIs and recent enrollment activity.
- New SQLite tables: `lessons` and `lesson_progress`, with foreign keys, uniqueness constraints, indexes, and idempotent starter lessons for the six seeded courses.
- Progress API: authenticated students can save lesson completion and last playback position only for their own active enrollment. Course enrollment is marked completed when every lesson is complete.
- Course lesson APIs enforce enrollment or course ownership on the server. Instructor ownership is checked for lesson creation/deletion.

### New routes

- `GET /api/dashboard` — role-specific dashboard data.
- `GET /api/courses/:id/lessons` — lesson list for an enrolled student or authorized course manager.
- `POST /api/courses/:id/lessons` — admin/instructor adds a lesson (instructor must own the course).
- `DELETE /api/lessons/:id` — admin/instructor deletes a lesson (instructor must own the course).
- `PUT /api/lessons/:id/progress` — student updates completion and playback position for an enrolled course.

### Run

```bash
npm install
cp .env.example .env
npm run dev:all
```

Open `http://localhost:5173`, sign in, then choose the account/dashboard action. Existing SQLite databases are migrated automatically when the API starts; no manual migration command is required.

The lesson video URL field is stored for future player integration. This stage does not include video file uploads, payment processing, certificates, or a hosted video player.


## Stage 6 — آزمون و ارزیابی آموزشی

- ساخت آزمون برای دوره‌های تحت مدیریت مدرس یا مدیر، همراه با سؤال‌های چهارگزینه‌ای و امتیاز هر سؤال.
- انتشار آزمون، تعیین مدت (۱ تا ۳۰۰ دقیقه) و حدنصاب قبولی.
- اجرای آزمون زمان‌دار برای دانشجوی دارای ثبت‌نام فعال؛ زمان پایان در سمت سرور کنترل می‌شود.
- تصحیح خودکار، محاسبه نمره وزنی، وضعیت قبولی و ذخیره امن پاسخ‌ها. کلید پاسخ صحیح در API آزمون دانشجو ارسال نمی‌شود.
- گزارش تحلیلی برای مدرس/مدیر و خلاصه سوابق آزمون دانشجو.

آزمون‌های این نسخه از نوع چهارگزینه‌ای و تصحیح خودکار هستند؛ سؤال تشریحی و تصحیح دستی در فاز توسعه بعدی قابل افزودن است.


## Stage 7 — گواهینامه‌های قابل اعتبارسنجی

- صدور گواهینامه یکتا برای هر ثبت‌نام تکمیل‌شده؛ تمام درس‌های دوره باید تکمیل شده باشند و دانشجو باید در تمام آزمون‌های منتشرشده دوره حدنصاب را کسب کرده باشد.
- شماره سریال غیرقابل حدس، QR Code و مسیر اعتبارسنجی عمومی.
- نمایش مدارک دانشجو در داشبورد و امکان چاپ/ذخیره به PDF از طریق مرورگر.
- لغو گواهینامه توسط مدیر از داشبورد همراه با ثبت دلیل و زمان لغو؛ اعتبارسنجی عمومی وضعیت لغو را نمایش می‌دهد.
- اطلاعات شخصی غیرضروری (مانند ایمیل دانشجو) در پاسخ عمومی اعتبارسنجی منتشر نمی‌شود.

متغیر اختیاری `PUBLIC_BASE_URL` را در محیط production روی آدرس عمومی HTTPS برنامه تنظیم کنید تا QR Code به نشانی درست اشاره کند. در محیط محلی مقدار پیش‌فرض `http://localhost:3001` است. برای تولید QR از بسته `qrcode` استفاده می‌شود.


## Stage 8 — سفارش، تخفیف و گردش‌کار پرداخت

- ثبت سفارش برای دوره‌های منتشرشده با snapshot عنوان و قیمت در لحظه خرید؛ تغییر بعدی قیمت دوره فاکتور قبلی را تغییر نمی‌دهد.
- پشتیبانی از کد تخفیف درصدی و مبلغ ثابت، تاریخ انقضا، سقف استفاده و فعال/غیرفعال‌سازی توسط مدیر.
- ثبت سفارش رایگان/صفرمبلغ و فعال‌سازی خودکار دسترسی در همان تراکنش.
- سفارش‌های دارای مبلغ تا زمان تأیید تراکنش توسط مدیر در وضعیت `pending` می‌مانند و دسترسی دوره را فعال نمی‌کنند.
- پنل دانشجو برای مشاهده تاریخچه سفارش‌ها، وضعیت آن‌ها و چاپ/ذخیره فاکتور سفارش به PDF.
- پنل مدیر برای مشاهده سفارش‌ها، جمع مبالغ پرداخت‌شده، تأیید دستی پس از بررسی مرجع تراکنش و ثبت وضعیت بازپرداخت.
- در صورت ثبت بازپرداخت، دسترسی فقط وقتی لغو می‌شود که سفارش پرداخت‌شده دیگری برای همان دوره وجود نداشته باشد و دانشجو هنوز پیشرفت درسی ثبت نکرده باشد.
- API سفارش و کوپن به نقش مدیر/دانشجو محدود شده و قیمت و مبلغ تخفیف فقط از پایگاه داده محاسبه می‌شوند؛ مبلغ ارسالی مرورگر قابل اعتماد نیست.

### Payment gateway limitation — مهم

این مرحله **درگاه بانکی واقعی یا دریافت آنلاین پول را پیاده‌سازی نمی‌کند**. درگاه هنوز به حساب پذیرنده، کلیدهای محرمانه و اطلاعات محیط آزمایشی/عملیاتی نیاز دارد. سفارش پرداختی با روش `manual` ساخته می‌شود؛ مدیر فقط پس از تطبیق واقعی تراکنش در بانک/درگاه باید آن را تأیید کند و شناسه تراکنش را ثبت کند. دکمه/endpoint تأیید دستی جایگزین callback امضاشده درگاه نیست. همچنین ثبت «بازپرداخت‌شده» در این نسخه صرفاً وضعیت سامانه را تغییر می‌دهد و انتقال وجه واقعی باید جداگانه در درگاه انجام شود.

### New routes

- `POST /api/checkout` — ایجاد سفارش و اعمال کد تخفیف.
- `GET /api/me/orders` — تاریخچه سفارش‌های دانشجو.
- `GET /api/admin/orders` — گزارش سفارش‌ها و آمار مدیر.
- `POST /api/admin/orders/:id/confirm` — تأیید دستی پس از بررسی واقعی تراکنش.
- `POST /api/admin/orders/:id/refund` — ثبت وضعیت بازپرداخت پس از انجام واقعی آن.
- `GET /api/admin/coupons` — فهرست کدهای تخفیف.
- `POST /api/admin/coupons` — ساخت کد تخفیف.
- `PATCH /api/admin/coupons/:id/status` — فعال/غیرفعال‌سازی کد تخفیف.

### Currency

مبالغ فعلی دوره‌های نمونه بر مبنای **تومان** هستند و در سفارش‌ها با کد داخلی `TOMAN` ذخیره می‌شوند. پیش از اتصال درگاه، واحد پول و تبدیل مبلغ موردنیاز آن در adapter اختصاصی همان درگاه باید به‌صورت صریح تعیین شود؛ مبلغ ریالی و تومانی را بدون تبدیل مشخص با هم مخلوط نکنید.

### Migration and verification

جداول `coupons` و `orders` با `CREATE TABLE IF NOT EXISTS` هنگام راه‌اندازی API ایجاد می‌شوند. برای شروع:
```bash
npm install
npm test
npm run build
npm run dev:all
```


## Stage 9 — درگاه آنلاین Stripe و Mollie با Webhook معتبر

این مرحله adapter پرداخت برای **Stripe Checkout** و **Mollie Payments API** اضافه می‌کند. اطلاعات کارت در Ashkan Academy دریافت یا ذخیره نمی‌شود؛ کاربر به صفحه میزبانی‌شده ارائه‌دهنده هدایت می‌شود.

### انتخاب درگاه

در `.env` یکی از این حالت‌ها را تنظیم کنید:
```env
PAYMENT_PROVIDER=none
# or stripe
# or mollie
PAYMENT_CURRENCY=EUR
PAYMENT_UNITS_PER_TOMAN=0.0001
PUBLIC_BASE_URL=https://your-public-https-domain.example
```

`PAYMENT_UNITS_PER_TOMAN` تعداد واحد خرد ارز (برای EUR یعنی سنت) به ازای هر تومان است. این مقدار **نرخ تبدیل زنده نیست**؛ مدیر سامانه باید نرخ و سیاست قیمت‌گذاری خود را تعیین کند و مقدار را با دقت تنظیم کند. قیمت‌های نمونه دوره‌ها در Stage 4 تا 9 به تومان نگهداری می‌شوند. اگر Stripe یا Mollie انتخاب شود ولی کلیدها/HTTPS/واحد پول تنظیم نشده باشند، Checkout به‌جای fallback خاموش، خطای پیکربندی می‌دهد.

### Stripe (Test mode first)

```env
PAYMENT_PROVIDER=stripe
PAYMENT_CURRENCY=EUR
PAYMENT_UNITS_PER_TOMAN=0.0001
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PUBLIC_BASE_URL=https://your-public-https-domain.example
```

در داشبورد Stripe یک endpoint به آدرس زیر بسازید:
`https://your-public-https-domain.example/api/webhooks/stripe`

رویدادهای لازم:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

`STRIPE_WEBHOOK_SECRET` باید secret همان endpoint باشد، نه API secret key. ابتدا با test keys و test webhook endpoint آزمایش کنید.

### Mollie

```env
PAYMENT_PROVIDER=mollie
PAYMENT_CURRENCY=EUR
PAYMENT_UNITS_PER_TOMAN=0.0001
MOLLIE_API_KEY=test_...
PUBLIC_BASE_URL=https://your-public-https-domain.example
```

در Mollie فقط EUR در این adapter فعال شده است. Webhook این آدرس را دریافت می‌کند:
`https://your-public-https-domain.example/api/webhooks/mollie`

Mollie webhook فقط شناسه پرداخت را ارسال می‌کند؛ سرور با API key خودش payment object را از Mollie بازیابی کرده و status، order metadata، مبلغ و currency را با سفارش داخلی تطبیق می‌دهد. برای توسعه محلی، webhook به localhost دسترسی ندارد؛ از HTTPS tunnel استفاده کنید.

### جریان پرداخت و امنیت

- مبلغ نهایی فقط از دیتابیس محاسبه می‌شود؛ قیمت مرورگر پذیرفته نمی‌شود.
- سفارش قبل از ایجاد Checkout در SQLite ثبت می‌شود و شناسه ارائه‌دهنده/مبلغ تبدیل‌شده ذخیره می‌شود.
- برگشت مرورگر از صفحه پرداخت به‌تنهایی به معنی پرداخت موفق نیست.
- دسترسی دوره فقط بعد از webhook معتبر و تطبیق شناسه سفارش، شناسه Checkout، مبلغ و currency فعال می‌شود.
- Stripe webhook با HMAC signature و پنجره زمانی محدود بررسی می‌شود؛ بدنه خام درخواست قبل از JSON parser خوانده می‌شود.
- Mollie webhook با دریافت payment object از API رسمی تأیید می‌شود.
- رویدادهای webhook ثبت می‌شوند و تکمیل سفارش در تراکنش SQLite idempotent است.
- تأیید دستی مدیر برای سفارش‌های Stripe/Mollie مسدود است؛ این سفارش‌ها فقط از مسیر webhook معتبر تأیید می‌شوند.
- صفحه بازگشت فقط وضعیت سفارش متعلق به همان کاربر را نمایش می‌دهد؛ query string به‌تنهایی مجوز دسترسی ایجاد نمی‌کند.

### نکات مهم قبل از Live

- ابتدا Test mode را کامل آزمایش کنید.
- `PAYMENT_UNITS_PER_TOMAN` را با نرخ مصوب و currency واقعی خود تعیین کنید؛ مقدار نمونه بالا صرفاً نمونه ریاضی است، نه نرخ تبدیل.
- قوانین مالیاتی، VAT، فاکتور قانونی، سیاست بازپرداخت و الزامات احراز هویت کسب‌وکار باید قبل از دریافت وجه واقعی بررسی شوند.
- بازپرداخت واقعی در این مرحله هنوز از API ارائه‌دهنده انجام نمی‌شود؛ پنل Stage 8 فقط وضعیت داخلی بازپرداخت را ثبت می‌کند. انتقال وجه باید در داشبورد درگاه انجام شود و سپس وضعیت سامانه به‌روزرسانی گردد.
- Webhookهای تولید باید روی HTTPS عمومی در دسترس باشند. کلیدهای API و signing secret فقط در `.env` سمت سرور نگهداری شوند و هرگز به متغیرهای `VITE_` منتقل نشوند.

### New routes

- `GET /api/payments/config` — وضعیت عمومی پیکربندی بدون افشای secrets.
- `POST /api/checkout` — ساخت سفارش و Checkout Session ارائه‌دهنده.
- `POST /api/webhooks/stripe` — دریافت و اعتبارسنجی Stripe events.
- `POST /api/webhooks/mollie` — بازیابی و اعتبارسنجی وضعیت Mollie payment.
- `GET /api/me/orders/:orderNumber` — مشاهده وضعیت سفارش متعلق به کاربر واردشده.

### Verification

```bash
npm install
npm test
npm run build
npm run dev:all
```


## Stage 10 — کیف پول، اعلان‌ها، پشتیبانی و گزارش‌های مدیریتی

### کیف پول دانشجو
- دفترکل غیرقابل‌ویرایش تراکنش‌ها با شناسه مرجع یکتا، مبلغ و موجودی پس از هر تراکنش.
- خرید دوره با کیف پول در یک تراکنش SQLite؛ اگر موجودی کافی نباشد نه موجودی تغییر می‌کند و نه ثبت‌نام ایجاد می‌شود.
- جلوگیری از خرج‌کردن بیش از موجودی و جلوگیری از ثبت دوباره یک مرجع تراکنش.
- افزایش اعتبار فقط از endpoint مدیریتی احراز هویت‌شده و با ثبت توضیح و مدیر انجام‌دهنده ممکن است. اتصال شارژ کیف پول به درگاه پرداخت آنلاین در این مرحله فعال نشده؛ پرداخت درگاه به‌صورت خودکار و بدون جریان شارژ مستقل به کیف پول تبدیل نمی‌شود.

مدیر برای افزودن اعتبار به دانشجو می‌تواند از مسیر `POST /api/admin/users/:id/wallet-credit` با بدنه `{"amount":50000,"description":"اعتبار هدیه پشتیبانی"}` استفاده کند. این عملیات فقط برای حساب دانشجوی فعال مجاز است.

### اعلان‌های داخلی
- اعلان‌های اختصاصی هر کاربر، شمارنده خوانده‌نشده، علامت‌گذاری تکی و خواندن همه.
- اعلان تأیید پرداخت و فعالیت‌های پشتیبانی.

### پشتیبانی
- ساخت تیکت با دسته‌بندی، پیام‌های متوالی و وضعیت قابل پیگیری.
- دانشجو فقط تیکت‌های خودش را می‌بیند؛ مدیر و مدرس به صف پشتیبانی دسترسی دارند.
- تغییر وضعیت و ثبت پاسخ توسط staff؛ اعلان پاسخ جدید برای دانشجو.

### ایمیل سیستمی
- ایمیل خوش‌آمدگویی و تأیید سفارش در صف outbox ذخیره می‌شود.
- در صورت تنظیم SMTP، ارسال خودکار با تلاش مجدد محدود (حداکثر ۵ تلاش برای هر پیام) انجام می‌شود؛ بدون تنظیم SMTP هیچ ایمیلی به‌صورت جعلی موفق اعلام نمی‌شود و پیام در صف باقی می‌ماند.
- تنظیمات SMTP فقط در سرور و فایل `.env` قرار می‌گیرند و نباید در frontend یا مخزن عمومی منتشر شوند.

نمونه تنظیمات:
```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-account
SMTP_PASS=your-app-password
SMTP_FROM=Ashkan Academy <no-reply@example.com>
```

### گزارش و تنظیمات آکادمی
- گزارش مالی با بازه تاریخ، درآمد سفارش‌های تأییدشده، سفارش‌های در انتظار/بازپرداخت، روند روزانه، تفکیک ارائه‌دهنده پرداخت و دوره‌های پرفروش.
- تنظیمات مجاز عمومی شامل نام آکادمی، ایمیل و نشانی پشتیبانی، واحد پول نمایشی و منطقه زمانی؛ کلیدها با allow-list کنترل می‌شوند.

### APIهای Stage 10
- `GET /api/me/wallet`, `POST /api/me/wallet/purchase`
- `POST /api/admin/users/:id/wallet-credit`
- `GET /api/me/notifications`, `PATCH /api/me/notifications/:id/read`, `POST /api/me/notifications/read-all`
- `GET/POST /api/support/tickets`, `GET/POST /api/support/tickets/:id`, `PATCH /api/admin/support/tickets/:id`
- `GET /api/admin/reports?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/settings/public`, `GET/PUT /api/admin/settings`

### نکات عملیاتی
- جداول Stage 10 به‌صورت additive و idempotent در startup ایجاد می‌شوند؛ دیتابیس Stage 9 حذف یا بازنویسی نمی‌شود.
- ایمیل‌ها نیازمند SMTP معتبر هستند. ارسال واقعی ایمیل در محیطی که SMTP تنظیم نشده باشد انجام نمی‌شود.
- بازپرداخت واقعی Stripe/Mollie همچنان باید در ارائه‌دهنده پرداخت انجام شود؛ ثبت بازپرداخت داخلی معادل انتقال پول نیست.
- برای اجرا و بررسی:
```bash
npm install
npm test
npm run build
npm run dev:all
```


## Stage 11 — کلاس زنده، برنامه جلسات و حضور و غیاب

- زمان‌بندی کلاس برای دوره‌های تحت مدیریت مدرس؛ مدیر می‌تواند برای دوره‌های آکادمی جلسه تعریف کند.
- اعتبارسنجی بازه زمانی، ظرفیت، لینک HTTPS و جلوگیری از هم‌پوشانی جلسات مدرس.
- رزرو و لغو رزرو دانشجو فقط در صورت ثبت‌نام فعال در دوره؛ جلوگیری از رزرو هم‌زمان دانشجو و رعایت ظرفیت در تراکنش SQLite.
- مشاهده جلسات متناسب با نقش: دانشجو فقط دوره‌های ثبت‌نام‌شده، مدرس جلسات خودش و مدیر همه جلسات.
- ثبت وضعیت حضور/غیاب توسط مدرس مسئول یا مدیر.
- گفت‌وگوی متنی محدود به مدرس و شرکت‌کنندگان رزروشده؛ پیام‌ها با سقف طول و کنترل دسترسی ذخیره می‌شوند.
- لینک جلسه HTTPS به‌صورت اختیاری ذخیره می‌شود تا بتوان سرویس‌هایی مانند Jitsi یا Zoom را متصل کرد.

### APIهای مرحله ۱۱
- `GET /api/live-sessions` — فهرست جلسات مجاز برای نقش فعلی.
- `POST /api/live-sessions` — ایجاد جلسه توسط مدیر یا مدرس مالک دوره.
- `POST /api/live-sessions/:id/book` و `DELETE /api/live-sessions/:id/book` — رزرو و لغو رزرو دانشجو.
- `GET /api/live-sessions/:id/attendance` و `PATCH /api/live-sessions/:id/attendance/:userId` — فهرست و ثبت حضور/غیاب.
- `GET/POST /api/live-sessions/:id/messages` — گفت‌وگوی متنی شرکت‌کنندگان.
- `PATCH /api/live-sessions/:id/status` — لغو یا تکمیل جلسه توسط مدیر/مدرس مسئول.

**محدودیت شفاف:** این مرحله زمان‌بندی، رزرو، حضور و غیاب و گفت‌وگوی متنی را فراهم می‌کند؛ سرویس تماس صوتی/تصویری میزبانی‌شده، ضبط کلاس، آپلود فایل و اعلان push هنوز به سرویس بیرونی و تنظیمات آن نیاز دارند. لینک ویدئوکنفرانس را می‌توان از سرویس انتخابی ارائه کرد.


## Stage 12 — learning workspace
- Course assignments with due dates, resubmission before deadline, instructor grading and private feedback.
- Lesson transcript storage with bounded text size and authenticated course-scoped search.
- HTTPS-only course resource links for documents, videos and supplementary material.
- Installable PWA shell with a conservative service worker: static shell may be cached, while `/api/` responses and personal data are never cached. Offline mode does not provide API access or offline video playback.

### Assignment workflow
Students need an active enrollment to submit assignments. Instructors can create assignments and grade submissions only for courses assigned to them; administrators can manage all courses. A late submission is rejected by the API. Submissions can be revised until the deadline; a resubmission resets prior grading and feedback.

### Transcripts and resources
Course managers can save a lesson transcript using `PUT /api/lessons/:id/transcript`; authenticated students enrolled in the course can search it using `GET /api/courses/:id/transcripts?q=...`. Transcript content is limited to 200,000 characters per lesson. Resource links must use HTTPS. Stage 12 stores external resource URLs; it does not yet upload or scan files.

### PWA
The web app is installable on supported browsers after deployment over HTTPS. The service worker caches only the application shell and same-origin static assets. It deliberately excludes API responses, authenticated data and video streams.


## Stage 13 — AI Learning Assistant

Stage 13 adds a server-side AI learning assistant while preserving the existing Vite, vanilla JavaScript, Express and SQLite architecture.

- Tutor endpoint with optional authorized course context (lessons and transcripts).
- Study-kit generation for summaries, flashcards and practice quizzes. Generated quizzes are study aids and are not automatically published as graded assessments.
- Instructor-only AI grading assistance for assignment submissions. Suggestions are advisory; the instructor must review and enter the final grade.
- Student learning insights based on recorded lesson completion.
- Server-side OpenAI Responses API integration; API credentials are never sent to the browser. Without a key, a limited deterministic fallback remains available.
- AI routes have a per-process rate limit and strict input length limits.

Configure `OPENAI_API_KEY` and a supported `OPENAI_MODEL` in the server `.env` to enable generated responses. Never prefix these secrets with `VITE_`. AI outputs can be inaccurate and must not replace instructor judgment or formal assessment.

### Stage 13 APIs
- `GET /api/ai/status` — public-to-authenticated-user feature status without secrets.
- `POST /api/ai/tutor` — ask the tutor, optionally scoped to an authorized course.
- `POST /api/ai/study-kit` — generate a summary, flashcards or practice quiz from authorized course material.
- `POST /api/ai/grade-assist/:submissionId` — instructor/admin-only grading suggestions.
- `GET /api/ai/learning-insights/:courseId` — student's own progress-based learning recommendations.


## Stage 14 — Adaptive Learning & Career Pathways

Stage 14 adds a student skill diagnostic and evidence-based next-step recommendations without changing the existing application stack.

- A 10-question diagnostic covering web development, programming, data/database fundamentals, problem solving/testing and professional communication.
- Server-side answer keys and scoring. The browser receives question text and options only; correct answers are never included in the question endpoint response.
- Assessment attempts and per-skill scores are stored in SQLite. A new attempt is retained as history; the latest attempt drives current recommendations.
- Career pathway matching for Frontend, Backend, Full-stack and Data Analyst roles, with a transparent percentage match based on the assessed skill areas.
- Adaptive next-step recommendations combine the latest skill profile with course completion and submitted quiz averages.
- Student-only APIs enforce ownership through the authenticated session; the diagnostic is not exposed as a high-stakes certification or hiring assessment.

### Stage 14 APIs
- `GET /api/me/skill-assessment/questions` — authenticated student receives diagnostic questions without answer keys.
- `POST /api/me/skill-assessment` — submits all answers, calculates the score server-side and stores the assessment atomically.
- `GET /api/me/skill-profile` — returns the student's latest assessment and per-skill scores.
- `GET /api/me/career-paths` — returns career-path matches based on the latest profile, or an unpersonalized baseline before assessment.
- `GET /api/me/adaptive-plan` — combines skill gaps, course progress and quiz average into a short prioritized learning plan.

The career match is an educational heuristic, not a guarantee of employability or a formal career assessment. Recommendations improve as course and assessment history grows. The Stage 14 schema is additive and uses `CREATE TABLE IF NOT EXISTS`, preserving existing Stage 13 data.


## Stage 15 — Career Centre, Resume Builder & Mock Interviews

Stage 15 adds a student career workspace that reuses the authenticated student account and existing skill profile.

- Editable career profile with headline, professional summary, skills, languages, work experience and education.
- Browser print flow for saving a clean resume as PDF; the user reviews the document before printing.
- Portfolio project management with bounded descriptions, technology tags and HTTPS-only external links.
- AI resume review using the server-side OpenAI Responses adapter. The review is advisory and must not invent credentials or work history. A deterministic checklist is returned when the AI key is not configured.
- Multilingual mock interviews in Persian, English or German, with beginner/intermediate/advanced levels and technical/behavioral/mixed formats.
- Interview history and transcript ownership enforced by the authenticated student account. Each session is limited to 12 candidate answers.
- All career profile, portfolio and interview data is private to its owner. AI endpoints share only the data required for the requested operation.

### Stage 15 APIs
- `GET/PUT /api/me/career-profile` — read and update the student's resume profile.
- `GET/POST /api/me/portfolio` and `DELETE /api/me/portfolio/:id` — manage owned portfolio projects.
- `POST /api/me/resume/analyze` — receive advisory resume feedback.
- `GET/POST /api/me/interviews` — list sessions and start a mock interview.
- `GET /api/me/interviews/:id` — read an owned interview transcript.
- `POST /api/me/interviews/:id/answer` — submit an answer and receive feedback plus the next question.
- `POST /api/me/interviews/:id/complete` — complete an active interview.

The Stage 15 schema is additive (`CREATE TABLE IF NOT EXISTS`) and does not alter existing payment, enrollment, certificate or learning records. Resume print uses the browser print dialog; it does not upload documents to a third party. AI review and mock interview generation require `OPENAI_API_KEY`; fallback prompts are clearly identified and are not represented as AI-generated. Mock interview feedback is practice guidance, not a hiring decision or guarantee of employment.

## Stage 16 — Employer Marketplace & Hiring Workspace

Stage 16 connects the learning and career centre to a lightweight employer marketplace. It reuses existing student accounts; company access is granted through organization memberships rather than introducing a publicly selectable privileged account role.

- Organization profiles with HTTPS website validation, industry, description and location.
- Owner/recruiter membership model. Only organization owners can add an existing active user as a recruiter.
- Job posts with employment type, work mode, experience level, required skills and optional salary range/currency.
- Authenticated job discovery with search and work-mode/employment filters. Skill-match percentages are transparent keyword overlap against the student's saved resume skills, not an AI hiring score.
- Student applications with an immutable resume/portfolio snapshot at submission time and one application per job.
- Employer application review, status updates (reviewing, interview, offered, rejected), employer note and applicant/recruiter conversation.
- Student application tracking and withdrawal while the application is in submitted/reviewing state.
- Organization membership and applicant ownership are checked server-side for every employer dashboard, resume and message endpoint.
- Bounded request payloads, allow-listed status values, HTTPS-only company websites and SQLite foreign keys/unique constraints.

### Stage 16 APIs
- `GET/POST /api/me/employer-organizations` and `POST /api/employer/organizations` — list or create an organization profile.
- `POST /api/employer/organizations/:id/members` — owner adds an existing active user as recruiter.
- `GET /api/jobs` — authenticated job search and skill-match estimate.
- `POST /api/jobs/:id/applications` — student applies with a resume snapshot.
- `GET /api/me/job-applications` and `POST /api/me/job-applications/:id/withdraw` — track or withdraw an eligible application.
- `GET/POST /api/employer/organizations/:id/jobs` — list and publish organization jobs.
- `PATCH /api/employer/jobs/:id/status` — publish, draft or close an organization job.
- `GET /api/employer/organizations/:id/applications` and `PATCH /api/employer/applications/:id` — review applications and update status.
- `GET/POST /api/job-applications/:id/messages` — private conversation between the applicant and organization members.

The marketplace does not scrape external job boards, verify company identity, perform background checks, send applications to third-party ATS systems or guarantee job availability. Organization and job-post content is user-submitted and should be moderated before public production launch. Salary amounts are employer-provided display values, not verified compensation. The schema is additive and preserves previous stage data.

## Stage 17 – Verified hiring and interview operations

Stage 17 adds:
- Employer verification submissions with admin-only review and status notifications.
- Interview scheduling for applications belonging to verified organizations, including HTTPS meeting links, timezone metadata, overlap prevention for both the organization and candidate, and student interview calendar.
- Optional SMTP invitation email when a meeting is scheduled; internal notification remains available without SMTP.
- Job-related resume analysis with deterministic skill evidence and optional OpenAI feedback. The analysis is advisory only and must not be used as an automated hiring decision. Protected or sensitive traits are explicitly excluded from the AI prompt.
- Employer hiring analytics for jobs, applications, interviews, offers, rejections and monthly application trends.

New API routes:
- `GET /api/me/employer-verification`
- `POST /api/employer/organizations/:id/verification` (organization owner)
- `GET /api/admin/employer-verifications` and `PATCH /api/admin/employer-verifications/:id` (admin)
- `POST /api/employer/applications/:id/interviews` (verified organization member)
- `GET /api/me/job-interviews` (student)
- `GET /api/employer/organizations/:id/interviews` and `/analytics` (organization member)
- `PATCH /api/employer/interviews/:id/status`
- `POST /api/employer/applications/:id/match-analysis`

Interview meeting providers are not provisioned by this application. Supply an HTTPS meeting URL from an external provider such as Jitsi or Zoom. Company verification is a manual review workflow; submitting company details does not itself verify the organization.


## Stage 19 — Production readiness, session security and operations

Stage 19 adds operational safeguards while retaining the existing Vite, Express and SQLite architecture.

- **Revocable sessions:** every login/registration creates a persisted, random session ID. Authentication checks the active server-side session on each request; logout revokes it. A user can list active sessions, revoke one session, or revoke all other sessions. Expired/revoked records are cleaned when a new session is issued, and each account is capped at ten active sessions. Existing pre-Stage-19 JWT cookies are intentionally invalidated at upgrade because they do not have a persisted session ID.
- **Mutation-origin protection:** unsafe `/api` methods reject cross-site Fetch Metadata and mismatched/malformed browser Origin headers. Set `APP_ORIGIN` to the exact public origin in production. Stripe and Mollie webhooks are exempt from browser-origin checks and must continue to rely on their provider signature/verification. Requests without an Origin header remain supported for non-browser API clients; browser cookies remain `SameSite=Strict`.
- **Proxy configuration:** set `TRUST_PROXY=true` only when the application is behind a trusted reverse proxy that overwrites forwarded headers. Set `COOKIE_SECURE=true` when serving the application over HTTPS.
- **Database backup:** `npm run db:backup` creates a SQLite online backup, checks integrity, and removes backups older than `BACKUP_RETENTION_DAYS` (default 14) from `BACKUP_DIR` (default `./backups`). Copy backups to off-host/object storage for disaster recovery; local backups alone are not sufficient.
- **Database restore:** stop the API first, then run `npm run db:restore -- ./backups/<backup-file>.sqlite`. The restore script validates the source and restored database before replacing the target. Always test restore procedures on a staging copy first.
- **CI:** GitHub Actions runs syntax checks, the Node test suite, the Vite production build and Playwright browser smoke tests on pushes and pull requests.
- **Browser smoke tests:** `npm run test:e2e` launches Vite and the API, then checks the app shell, health endpoint and OpenAPI endpoint. CI installs Chromium automatically.

### Stage 19 APIs
- `GET /api/me/sessions` — list the authenticated user's active sessions (current session is identified).
- `DELETE /api/me/sessions/:id` — revoke one owned session. Revoking the current session also clears its cookie.
- `POST /api/me/sessions/revoke-others` — revoke all other active sessions for the authenticated user.

### Production environment additions
- `APP_ORIGIN=https://academy.example.com` — exact public origin, no trailing path.
- `TRUST_PROXY=true` — only if a trusted reverse proxy is configured.
- `COOKIE_SECURE=true` — required for HTTPS production deployments.
- `BACKUP_DIR=./backups` and `BACKUP_RETENTION_DAYS=14` — backup destination and local retention.

The application does not schedule backups automatically. Configure a host-level scheduler (cron, systemd timer or a managed backup job), copy backups off-host, encrypt them at rest, and periodically test restores. CI validates build and browser smoke flows, but does not deploy to production or replace a full load/security assessment.


## Stage 20 — SaaS subscriptions and billing

This release continues Stage 19 and adds a fixed-term SaaS subscription layer for personal accounts and employer organizations:

- Seeded Free, Basic, Professional and Enterprise plan catalogue, with monthly/yearly pricing and JSON feature entitlements.
- Personal and organization billing scopes. Only an organization owner or academy admin can manage that organization's billing.
- Hosted one-time checkout for paid subscription periods through the already-configured Stripe or Mollie gateway. Subscription metadata is carried through the provider checkout and validated in the signed/verified webhook before activation.
- Subscription invoices with immutable price/plan snapshots, provider references, idempotent paid-state handling, and checkout URL recovery after a browser reload.
- Cancellation immediately for pending checkout or at the end of the current paid period. A paid checkout for a replacement plan supersedes the previous active plan only after verified payment.
- Admin subscription metrics including normalized monthly recurring revenue (MRR) and paid invoice totals.
- Organization feature enforcement for recruiter seats and active job-post limits; AI-assisted employer matching is available only when the organization plan includes the AI entitlement. Rule-based matching remains available without the paid AI entitlement.
- Dashboard plan selection, personal/company billing scope selector, invoice history and pending checkout recovery.

### Stage 20 setup

```powershell
npm install
Copy-Item .env.example .env
npm test
npm run check
npm run build
npm run dev:all
```

Configure the existing payment gateway settings (`PAYMENT_PROVIDER`, provider credentials, `PAYMENT_CURRENCY`, `PAYMENT_UNITS_PER_TOMAN` and public HTTPS `PUBLIC_BASE_URL`). The same verified Stripe/Mollie webhook endpoints process course orders and subscription invoices. Do not expose provider secrets in frontend variables.

### Important billing model limitations

- Paid subscription periods are prepaid through one-time hosted checkout. Automatic recurring card charges, saved payment methods, dunning, proration and automatic renewal are not implemented. Customers must initiate renewal before/after expiry.
- Plan prices are seeded in Toman and converted using the operator-managed `PAYMENT_UNITS_PER_TOMAN`; this is not a live FX rate. Mollie remains EUR-only in the current adapter.
- Enterprise is a sales-assisted/custom contract plan and cannot be purchased through self-service checkout.
- Subscription entitlements are exposed through `GET /api/me/entitlements`; this stage enforces organization recruiter-seat limits, job-post limits and AI job-match access. It does not yet enforce every catalogued feature limit (for example course/student quotas) across all legacy modules.
- This is organization-scoped billing within the existing academy, not yet a fully isolated multi-academy SaaS control plane. Tax/VAT calculation, legal invoice numbering per jurisdiction, refunds/credit notes and accounting exports need jurisdiction-specific implementation before commercial launch.

### Stage 20 API routes

- `GET /api/subscription/plans`
- `GET /api/me/subscription` and `GET /api/me/subscription/invoices`
- `GET /api/me/entitlements`
- `POST /api/me/subscription/activate-free`
- `POST /api/me/subscription/checkout`
- `POST /api/me/subscription/:id/cancel`
- `GET /api/admin/subscriptions` and `GET /api/admin/subscriptions/metrics`

### Stage 20 validation

The repository includes 74 automated Node tests, including provider-checkout metadata tests for Stripe and Mollie. Run `npm test`, `npm run check`, `npm run build`, and the Playwright suite in the target deployment environment. Live provider payments still require real test-mode credentials and a publicly reachable HTTPS webhook URL.


## Stage 21 — Multi-academy, recurring billing and affiliates

- Academy tenants have independent slugs, memberships, locale/timezone settings, branding and verified custom domains. Tenant billing still uses the existing personal/organization subscription scope; a dedicated per-academy billing ledger is not yet introduced. Domain ownership is checked through a TXT record at `_ashkan-academy.<domain>`; DNS propagation may take time.
- Courses created while visiting a verified academy domain are stored with that `academy_id`; public course catalogue, course routes and enrollment listing are tenant-scoped. Legacy courses remain on the platform's default tenant until an explicit migration is planned.
- `POST /api/me/subscription/start-trial` grants one 14-day Basic or Professional trial per personal/organization billing scope. Trials expire without automatic charging.
- `POST /api/me/subscription/recurring-checkout` uses Stripe Billing Checkout (`mode=subscription`) for genuine monthly/yearly recurring payments. Stripe webhook events maintain subscription status, renewal periods and invoices. Mollie remains prepaid/manual renewal; this version does not claim Mollie recurring mandates.
- VAT is operator-configured through `VAT_RATE_BPS`; the default is 0. Tax details are stored with recurring subscription invoices (prepaid checkout VAT handling is not yet unified). VAT number syntax is checked only; no VIES/official tax-number validation is performed and this is not a tax-compliance determination.
- Affiliate codes are user-attributed once. Commissions are created from paid subscription invoices and require administrator approval/payment tracking; no automatic payout is made.
- Custom domains require DNS TXT verification. TLS certificates and DNS routing must be configured at the hosting provider; the application does not issue certificates.

For production, configure Stripe webhook events including `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, and `customer.subscription.deleted`. Test with Stripe test-mode keys before enabling live billing.

## Stage 22 – Academy operations and migration

- Academy subscriptions are scoped independently from personal and employer-organization subscriptions. Owners/admins can inspect them at `GET /api/academies/:id/subscription` and start a provider checkout at `POST /api/academies/:id/subscription/checkout`.
- Academy usage is available at `GET /api/academies/:id/usage`; course creation and student enrollment enforce the active academy plan's course/student limits.
- Legacy courses are not assigned to an academy automatically. A global administrator must first inspect `GET /api/admin/academies/:id/migration-preview`, then explicitly execute `POST /api/admin/academies/:id/migrate-legacy-courses` with `{ "confirmSlug": "exact-academy-slug" }`. This one-time operation moves legacy courses; dependent lesson/enrollment/order records remain linked by their existing course IDs. Back up the database before running it.
- Academy subscription checkout uses the configured one-time provider checkout. Automatic recurring renewal for academy subscriptions is not enabled by this stage; the recurring Stripe flow remains separately available for the existing personal/organization billing routes.


## Stage 23 – Academy team governance

- Academy owners can issue seven-day email invitations for existing or new accounts. Invite tokens are random, stored only as SHA-256 hashes, single-use, revocable, and accepted only by an authenticated account with the invited email address.
- Owners can grant allow-listed per-member permissions: `manage_members`, `manage_courses`, `manage_billing`, `view_reports`, `manage_branding`, and `manage_domains`. Owners and global admins retain their elevated access.
- Ownership transfer is transactional and restricted to the current academy owner transferring to an existing member. The previous owner becomes an academy admin and an immutable transfer history row is recorded.
- Academy overview reports are scoped to one academy and require `view_reports` permission (or owner/admin access).
- Configure SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) to deliver invitation emails. Without SMTP, emails remain queued in the outbox and invitations can still be managed by API.

New endpoints:
- `GET/POST /api/academies/:id/invitations`
- `POST /api/academies/invitations/accept`
- `DELETE /api/academies/:id/invitations/:inviteId`
- `PUT /api/academies/:id/members/:userId/permissions`
- `POST /api/academies/:id/transfer-ownership`
- `GET /api/academies/:id/reports/overview`

Stage 23 does not yet provide a complete visual administration interface for every endpoint; these capabilities are exposed through the authenticated API and documented in OpenAPI.


## Stage 24 – Academy Administration UI

The dashboard now includes a graphical academy administration center for: 
- listing academy members and their roles;
- creating and revoking email invitations;
- editing allow-listed member permissions (owner/global-admin only);
- transferring academy ownership with an explicit confirmation;
- viewing academy-scoped usage and billing reports when permitted;
- global academy status management for global administrators.

The panel uses the existing authenticated academy APIs. Invitation delivery requires SMTP configuration. Global administration endpoints require the global `admin` role.

## Stage 25 — Academy Content Studio

Stage 25 adds an academy-scoped public page builder and a safe external media-link library.

- Manage public pages with `heading`, `text`, and HTTPS `link` blocks. Raw HTML is not accepted.
- Draft and publish pages independently for each academy.
- Public page data is available at `GET /api/public/academies/:academySlug/pages/:pageSlug`.
- Manage externally hosted media links at `/api/academies/:id/media`. This release stores HTTPS references; it does not upload files to the application server.
- Export the selected academy overview report as UTF-8 CSV from the dashboard.
- Dashboard notification count refreshes every 30 seconds while the dashboard is open (polling, not WebSocket).

All page and media management endpoints require the academy `manage_branding` permission. Page content is stored as validated structured blocks and returned as JSON for a frontend/public-site renderer.

## Stage 26 — Secure Media Uploads and Public Academy Pages

- Adds authenticated academy-scoped binary upload endpoint: `POST /api/academies/:id/media/upload?title=...`.
- Upload body must use `Content-Type: image/png`, `image/jpeg`, `image/webp`, or `application/pdf`; maximum size is 8 MiB.
- The server validates file signatures (not only the supplied MIME type), generates an unguessable filename, and stores the asset under `UPLOAD_DIR` (default `./uploads`).
- Public asset delivery is available at `GET /api/public/media/:fileName`; only files indexed in the academy media library are served, with `nosniff` and inline disposition headers.
- Existing public page JSON endpoint remains `GET /api/public/academies/:slug/pages/:pageSlug`; frontend clients can render the allow-listed text, heading and HTTPS-link blocks without injecting raw HTML.
- This release does not provide malware scanning or video uploads. Keep uploads on a non-executable storage volume and add antivirus scanning before accepting untrusted production uploads.


## Stage 27 — Media Quotas and Page Starter Templates

- Adds authenticated local image/PDF uploads to the academy media library, with configurable per-file limits (`MEDIA_UPLOAD_MAX_BYTES`, default 8 MiB) and per-academy storage quotas (`MEDIA_ACADEMY_QUOTA_BYTES`, default 250 MiB).
- Deleting an uploaded media record also removes its owned local file after validating the generated filename and storage path. External HTTPS media links are never deleted from remote hosts.
- Adds three starter page-content templates (minimal, course catalog and corporate) to the page editor. Templates populate validated structured blocks; raw HTML remains unsupported.
- Upload formats remain PNG, JPEG, WebP and PDF. Video transcoding, malware scanning and object-storage/S3 support are not included in this stage.

Configure `UPLOAD_DIR`, `MEDIA_UPLOAD_MAX_BYTES` and `MEDIA_ACADEMY_QUOTA_BYTES` in `.env` for production deployments. Keep the upload directory on persistent storage and back it up with the database.


## Stage 28 — Visual page editor (v1.28.0)

- Added a visual block editor for public academy pages with heading, text and HTTPS-link blocks.
- Blocks can be added, removed, reordered with drag-and-drop, and moved with keyboard-friendly up/down controls.
- Added a live text preview; the existing safe structured-block API remains the persistence boundary (no raw HTML).
- Existing text-draft syntax remains supported for compatibility.
- Added unit tests for draft parsing/serialization and immutable block reordering.

Validation: `node --test` (102 tests passed) and `npm run check` passed. `npm run build` could not run in this environment because dependencies are not installed (`vite: not found`); run `npm install` before building. Browser-based drag-and-drop E2E testing has not been performed.

## Stage 29 — Course video player (v1.29.0)

- Added a course video player for HTTPS MP4/WebM/OGV sources and supported YouTube/Vimeo embeds.
- Direct-file playback resumes from the student's last saved position; progress is saved periodically, on pause, and when the page is hidden. Completion is recorded when the media ends or the student marks the lesson complete.
- Added playback speed controls and optional HTTPS WebVTT captions (Persian, English, German, or Arabic).
- Lesson video URLs are validated server-side; arbitrary embed hosts and non-HTTPS sources are rejected. Embedded provider playback remains subject to provider restrictions and does not expose reliable playback-position events to the academy.
- Existing enrollment checks continue to protect lesson metadata and video URLs. This is application-level access control; a publicly accessible third-party media URL is not DRM-protected. Use private/signed CDN URLs for paid content.
- Migration adds optional `captions_url` and `captions_language` columns to existing databases without destructive changes.

## Stage 30 — private lesson video uploads

- Instructors can upload MP4, WebM, and Ogg video files directly from the course lesson manager.
- Uploads are validated using file signatures (not the browser-supplied filename or MIME type) and stored under `UPLOAD_DIR/videos` with cryptographically random names.
- Default per-file limit is 100 MB; configure `LESSON_VIDEO_MAX_BYTES` (accepted range 1–500 MB).
- Lesson video playback uses an authenticated endpoint with HTTP byte-range support, so browser seeking works without exposing a public file URL.
- Only the course instructor/admin or an actively enrolled student can stream the lesson video.
- Replacing or deleting a lesson removes its previously managed local video file.
- Supported upload formats: MP4, WebM, Ogg. This stage does not transcode files, generate thumbnails, scan for malware, or integrate an external object-storage provider. Back up `UPLOAD_DIR` together with the SQLite database.

## Stage 31 — Background video processing

- Uploaded lesson videos are queued in SQLite and processed asynchronously after the API starts.
- FFprobe extracts duration and frame dimensions; FFmpeg creates a JPEG poster image.
- Processing status is available to enrolled students and the course instructor/admin at `GET /api/courses/:id/lessons/:lessonId/video-processing`.
- Generated posters are served through an authenticated lesson-scoped endpoint and are not public static files.
- Jobs interrupted by an API restart are returned to the queue. Processing errors are recorded without removing the original playable upload.
- Configure `FFMPEG_PATH` and `FFPROBE_PATH` if the executables are not on PATH. The default executable names are `ffmpeg` and `ffprobe`.
- This stage generates posters and metadata only; transcoding, HLS packaging, malware scanning, and object storage are not included.


## Stage 32 — Adaptive HLS streaming

- Completed lesson-video processing now creates an HLS VOD master playlist and up to three renditions (360p, 720p, 1080p), limited to the source video's available height.
- HLS manifests and MPEG-TS segments are served through authenticated, enrollment/ownership-checked routes. Requests use the existing session cookie, including Hls.js XHR credentials.
- The student lesson player prefers HLS.js where supported and uses native HLS where available; the original MP4/WebM/Ogg source remains the fallback.
- FFmpeg must include `libx264` and AAC encoder support. HLS output is stored alongside uploaded videos under `UPLOAD_DIR/videos`.
- This stage does not yet include S3-compatible remote storage, encryption/DRM, or live streaming. HLS segments are access-controlled, but this is not DRM.


## Stage 33 — Video analytics and storage observability

- Adds idempotent, enrollment-protected watch telemetry (`POST /api/lessons/:id/watch-event`). Clients send a unique `eventId`, `watchedSeconds` (0–30), and `positionSeconds`; duplicate IDs are ignored.
- Adds instructor/admin course reporting at `GET /api/courses/:id/video-analytics`, including per-lesson views, unique learners, watched seconds, and local video/HLS storage usage.
- Watch telemetry is aggregated by course and lesson; it does not store IP addresses or raw playback histories beyond event timestamps and bounded positions.
- Storage reporting currently describes local disk only (`storageDriver: local`). S3-compatible remote storage is deliberately not advertised as implemented in this stage.
- Run `npm test` and `npm run check` after installation.


## Stage 34 — Cloud object storage

The academy media library supports a storage adapter with a local default and an optional S3-compatible provider (AWS S3, Cloudflare R2, or MinIO). New academy media uploads are written under the `media/` object prefix; existing local media files remain readable during migration. The authenticated media-library database lookup remains the authorization gate before an object is served.

Set `STORAGE_DRIVER=local` for the default filesystem provider. To enable S3-compatible storage, set `STORAGE_DRIVER=s3` and configure `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. Set `S3_ENDPOINT` for R2/MinIO/custom endpoints and `S3_FORCE_PATH_STYLE=true` when required by the provider. `S3_PUBLIC_BASE_URL` is an optional CDN URL helper; media responses continue to use the application's API route and access checks.

The Stage 34 adapter currently covers the academy media library. Lesson-video ingestion, FFmpeg/HLS processing, and their analytics remain on local disk because the processing worker still uses filesystem paths; moving that pipeline to object storage is a separate follow-up stage.


## Stage 35 — Cloud video pipeline and migration

Lesson-video uploads, source reads, posters, adaptive HLS playlists and segments now use the same storage adapter as the media library. The FFmpeg worker downloads a source object to an isolated temporary workspace, processes it there, uploads the poster and HLS assets back to the configured provider, and removes its temporary files. Video playback keeps authenticated access checks and byte-range requests; the S3 adapter sends ranged GET requests instead of downloading an entire video for each seek.

Video analytics now reports object storage usage for the configured provider. Existing local objects remain available through their original `videos/` keys. To migrate a previous local video directory to S3, configure `STORAGE_DRIVER=s3` and the S3 credentials, then run `npm run storage:migrate:videos` for a dry run. Run `npm run storage:migrate:videos -- --apply` to copy missing objects. The migration is non-destructive: source files are never deleted, existing destination objects are skipped, and the command can be safely rerun.

The migration command must be run while the old local `uploads/videos` directory is still available. Keep a backup and verify the destination bucket before switching production traffic.


## Stage 36 — Signed video delivery and CDN caching

Authorized instructors and enrolled students can request short-lived delivery links from `GET /api/courses/:courseId/lessons/:lessonId/video-delivery`. The response contains signed source, poster, and (when processing is complete) HLS master-playlist URLs. Signatures are HMAC-SHA256, bound to the exact request path, expire after a bounded TTL (30–3600 seconds), and are compared using constant-time equality. Signed HLS manifests rewrite only recognized rendition/segment paths into separately signed URLs. Requests without a valid signature continue through the normal session authentication and enrollment checks.

Configure `VIDEO_DELIVERY_SECRET` with a unique random secret of at least 32 characters. `VIDEO_DELIVERY_TTL_SECONDS` defaults to 3600. Set `VIDEO_CDN_BASE_URL` to the CDN hostname only after configuring the CDN to forward the signed query parameters and required Range headers to the application. Signed media segments use a bounded shared-cache TTL; manifests use a shorter TTL. Unsigned/session-based playback remains `private, no-store`.

The CDN is optional: without `VIDEO_CDN_BASE_URL`, signed URLs use the application's own origin. Configure HTTPS, cache-key query forwarding (at least `expires` and `sig`), Range request forwarding, and origin access restrictions in your CDN provider. Never configure the CDN to ignore the signature query parameters: doing so can allow a cached object to bypass origin signature validation. Do not cache API JSON, login responses, or unsigned media routes.


## Stage 37 — Learning experience and engagement

- Students can create private notes and timestamp bookmarks for enrolled course lessons.
- Timestamp marks jump the lesson video to the saved position; each mark can be removed by its owner.
- Course learning search covers lesson titles, descriptions, and available lesson transcripts.
- A personalized next-lesson suggestion prioritizes resuming an unfinished lesson, then follows curriculum order.
- Access to notes, search, and recommendations is checked against the student's active course enrollment.


## Stage 38 — AI-powered lesson study tools

- Lesson-specific AI summaries, transcript-based multiple-choice quizzes, and plain-language explanations.
- The server uses only the saved lesson transcript and the configured OpenAI Responses API model.
- Requests require normal course-learning access and are rate-limited by the existing AI limiter.
- If a lesson has no usable transcript or the API key is missing, the endpoint explains the limitation instead of inventing lesson content.
- AI output is a study aid and requires instructor/learner verification; generated quizzes are not automatically published or graded.
- Configure `OPENAI_API_KEY` on the server. `OPENAI_MODEL` defaults to `gpt-4.1-mini`.


## Stage 39 — Adaptive learning and spaced repetition

- Completing a lesson schedules its first review for the following day.
- A personalized due-review queue lists lessons that are ready to revisit.
- Students rate recall from 0 to 5; successful recall progressively increases the interval, while a difficult recall schedules a short retry.
- The schedule uses a bounded SM-2-style interval/ease calculation and is isolated per student.
- Adaptive learning summary combines the latest skill assessment, weak skill areas, due reviews, and recent quiz performance.

## Stage 40 — Gamification, XP and student achievements

- Completing a lesson for the first time awards 20 XP; completing every lesson in a course awards a one-time 100 XP course bonus.
- XP is recorded in an idempotent event ledger, so retrying the same lesson-completion request cannot duplicate its reward.
- Student levels progress through six named ranks, with a progress indicator and the remaining XP to the next level.
- Meaningful lesson-completion activity updates the daily streak; repeated activity on the same UTC date does not inflate it.
- Achievement badges are awarded for the first completed lesson, 10 completed lessons, and a 7-day learning streak.
- The student dashboard includes total XP, level progress, current/best streak, earned badges, and recent XP events.
- Gamification data is private to the authenticated student and does not expose a cross-tenant leaderboard.


## Stage 41 – Learning challenges and academy leaderboard

- Daily and weekly lesson-completion challenges with idempotent XP rewards.
- Academy-scoped student leaderboard with membership authorization and a personal rank.
- Student dashboard cards for challenge progress and top ranking positions.
- Challenge and ranking calculation tests.

The leaderboard requires an active academy membership; users cannot query another academy unless they are members of it.

## Stage 42 — Student Community & Discussions (v1.42.0)

- Academy-member-only discussion feed with title and body validation.
- Thread replies and per-member like/unlike reactions.
- Community data is scoped to the academy membership; non-members cannot read, post, reply or react.
- Request throttling on discussion and reply creation, bounded payload sizes, and escaped rendering in the student dashboard.
- SQLite tables: `community_posts`, `community_comments`, and `community_reactions` with foreign keys and indexes.
- API: `GET/POST /api/academies/:id/community`, `GET/POST /api/community/posts/:id/comments`, and `POST /api/community/posts/:id/like`.

Validation: `npm test` (139 passed) and `npm run check` passed. `npm run build` could not run in this environment because Vite is not installed (`vite: not found`). Install dependencies with `npm install` before starting the development servers.


## Stage 43 — Private messaging (v1.43.0)

- Added private one-to-one conversations scoped to shared academy membership.
- Added inbox summaries, unread counters, message read receipts, and in-app notifications.
- Added a student dashboard messaging panel with member discovery and conversation history.
- Added server-side message validation, stable participant-pair uniqueness, and membership checks on every read/write.
- Messages are text-only in this stage; file attachments and real-time WebSocket delivery are not included yet.


## Stage 44 — Live class feedback & instructor insights (v1.44.0)

- Students who were marked present can submit or update a 1–5 rating and an optional bounded comment after a live class ends.
- Feedback is unique per student and session; repeat submissions update the existing record.
- Instructors and academy admins can view per-session response counts, average rating, high/low rating counts, and written feedback.
- Added SQLite constraints and indexes, role/ownership checks, and dashboard feedback forms.
- API: `GET /api/me/live-session-feedback`, `POST /api/live-sessions/:id/feedback`, and `GET /api/live-sessions/:id/feedback-summary`.

Validation: `npm test` and `npm run check`. The frontend build requires installed Vite dependencies (`npm install`).

## Stage 45 — Public student portfolio & credential showcase (v1.45.0)

- Students can explicitly opt in to a public portfolio page with a high-entropy, unguessable share token; profiles remain private by default.
- Public pages show only the student's name, career headline/summary, declared skills and languages, portfolio projects, and active course certificates. Account email, password data, private messaging, and revoked certificates are never exposed.
- Students can disable sharing at any time; disabling removes the active token so previously shared links stop working.
- Public pages include links to the existing official certificate verification endpoint. Public portfolio data is served through a separate read-only API and a responsive HTML page with a restrictive Content Security Policy.
- Added additive SQLite migrations for `career_profiles.is_public` and `career_profiles.public_token`.
- API: `PUT /api/me/portfolio/visibility`, `GET /api/public/portfolio/:token`, and public page `GET /portfolio/:token`.

Validation: `npm test` and `npm run check`. The production frontend build requires installed Vite dependencies (`npm install`).


## Stage 46 — Candidate job-readiness insights (v1.46.0)

- Added a candidate-facing readiness endpoint for each published job (`GET /api/jobs/:id/readiness`).
- Reports matched and missing listed skills, profile-section completeness, and practical resume-improvement suggestions.
- Added an explainable readiness panel to job cards in the student career center.
- Guidance is advisory only, based solely on candidate-provided career data, and must not be used as an automated hiring decision.
- Added unit coverage for matched/missing skills, profile completeness, and empty-data handling.


## Stage 47 — Personal Career Roadmap

- Students can create a career goal with a target role, optional target date, current level and focus skills.
- The roadmap derives skill gaps from the saved career profile and latest skill assessment, then generates four actionable milestones.
- Milestones can be marked complete or reopened; progress is calculated from persisted milestone state.
- Published courses are suggested when their title, description or category matches identified skill gaps.
- API: `GET /api/me/career-roadmap`, `PUT /api/me/career-roadmap`, and `PATCH /api/me/career-roadmap/milestones/:key`.
- The roadmap is private to the authenticated student and does not expose profile data publicly.


## Stage 48 — Project-based learning and rubric assessment

- Existing course assignments now support optional weighted assessment rubrics. Criterion points must add up to the assignment maximum score.
- Instructors can score each rubric criterion; the server validates every criterion and requires the final score to equal the rubric total.
- Previous submission versions are retained before a resubmission. `GET /api/submissions/:id/revisions` is available only to the student owner or an instructor/admin authorized to manage that course.
- Existing assignments without rubrics remain compatible.
- New tables: `assignment_rubric_criteria`, `submission_revisions`, and `submission_rubric_scores`.


## Stage 49 — Student Project Showcase (v1.49.0)

- Students can submit graded assignment work to a public project showcase with a summary, HTTPS repository/demo links, and technology tags.
- Submissions remain private until the course instructor (or academy administrator) approves them.
- Public listings expose approved projects only; review notes and student contact details are never published.
- Authenticated students in the same academy can vote once per project; authors cannot vote for their own work.
- Students can update a submitted showcase; any edit returns it to pending review.
- Public gallery page: `/projects.html` (searchable responsive gallery).\n- New API routes: `/api/me/project-showcases`, `/api/project-showcases`, `/api/project-showcases/:slug`, `/api/project-showcases/:id/vote`, `/api/instructor/project-showcases`, and `/api/instructor/project-showcases/:id/review`.


## Stage 50 — Employer Project Evaluation (v1.50.0)

- Employer members can discover instructor-approved student projects from an organization-scoped workspace.
- Recruiters can record structured feedback for technical depth, documentation, and presentation (each rated 1–5), plus a constructive written review.
- An organization can maintain one current review per project; subsequent feedback edits update that review.
- Students can access their employer feedback through `GET /api/me/project-showcases/reviews`.
- Employers use `GET /api/employer/project-showcases?organizationId=...` and `POST /api/employer/project-showcases/:id/reviews`.
- Feedback is advisory and must not be used as an automated hiring decision.


## Stage 51 — AI Career & Talent Intelligence (v1.51.0)

- Student career intelligence combines declared skills, portfolio technologies and approved project technologies to provide transparent skill-match recommendations for active jobs.
- A profile completeness snapshot identifies missing profile sections and suggests concrete next steps.
- Employer talent pool lists only active students who explicitly enabled public portfolio sharing, with public headline, summary, skills and approved-project counts; contact details and private profile fields are excluded.
- New student endpoint: `GET /api/me/career-intelligence`.
- New employer endpoint: `GET /api/employer/organizations/:id/talent-pool` (organization membership required).
- Career matching is explainable guidance, not a hiring verdict or automated selection score.

## Stage 52 — Learning & Career Analytics (v1.52.0)

- Added an administrator learning analytics workspace with academy-scoped KPIs for courses, active learners, enrollments, verified revenue, course completion and lesson completion.
- Added course-level completion metrics and instructor activity summaries.
- Added CSV export for course performance (`GET /api/admin/learning-analytics/export.csv`).
- Analytics endpoints are admin-only and constrain course, enrollment and revenue data to the active academy (or legacy unassigned courses when no academy context is active).
- Added tested aggregation and CSV-escaping helpers. Run `npm test` and `npm run check` before deployment.

## Stage 53 — Advanced Learning Intelligence (v1.53.0)

- Added `GET /api/me/learning-intelligence` for authenticated students. The endpoint only reads the current student's enrollments, lesson progress, submitted quiz results, spaced-repetition queue and latest diagnostic skill assessment.
- Added an explainable learning-risk score with low/medium/high bands, progress and assessment signals, review backlog, inactivity and skill-gap indicators.
- Added prioritized, actionable interventions and a student dashboard panel with course progress, refresh action and methodology disclosure.
- The score is a heuristic learning-support indicator, not a guaranteed prediction of academic outcomes. No automated high-stakes decisions are made from it.
- Added unit tests for elevated risk, empty student history, value bounds and recommendation limits.

## Stage 54 — AI Personal Learning Coach (v1.54.0)
- Personalized weekly learning plan based on course progress, recent quiz average, due spaced-repetition reviews, and assessed skill gaps.
- Prioritized short study activities with estimated time and day suggestions.
- Student-only API endpoints: `GET /api/me/learning-coach` and `POST /api/me/learning-coach/completions`.
- Daily completion markers are isolated per authenticated student and stored in SQLite.
- Explainable deterministic recommendations; no claims of predicting academic outcomes.


## Stage 54 — AI Personal Learning Coach (v1.54.0)

- Adds a daily and weekly learning plan based on course progress, due spaced-repetition reviews, recent quiz performance, skill gaps and the explainable learning-risk signal.
- Students can check off suggested activities; completions are stored per student and plan date.
- New student endpoints: `GET /api/me/learning-coach` and `POST /api/me/learning-coach/tasks/:taskKey/complete`.
- Plan generation is deterministic and transparent; it does not claim guaranteed academic outcomes or autonomous AI decisions.

## Stage 54 — AI Personal Learning Coach (v1.54.0)

- Adds a personalized weekly study plan based on active course progress, due spaced-repetition reviews, recent quiz scores and skill-assessment gaps.
- Presents a prioritized schedule with estimated minutes and actionable learning tasks in the student dashboard.
- Students can mark tasks complete; completion records are scoped to the authenticated student and current date.
- Endpoints: `GET /api/me/learning-coach` and `POST /api/me/learning-coach/completions`.
- Recommendations are transparent and advisory; they do not guarantee academic outcomes.


## Stage 55 — AI Live Learning Tutor (v1.55.0)

- Adds a student-only, interactive lesson tutor grounded in the selected lesson transcript.
- Lists enrolled lessons with usable transcripts and stores private per-student, per-lesson conversation history.
- Adds authenticated endpoints: `GET /api/me/learning-tutor/lessons`, `GET /api/me/learning-tutor/:lessonId/history`, and `POST /api/me/learning-tutor/message`.
- Reuses the server-side OpenAI Responses adapter; `OPENAI_API_KEY` remains server-only. When the key is missing, the endpoint returns a clear unavailable response and does not fabricate an answer.
- Enforces enrollment access, message size limits, rate limiting, bounded history, and prompt-injection boundaries around lesson content.
- New test coverage validates input boundaries, prompt grounding, and bounded conversation context.

To enable generated tutor responses, configure `OPENAI_API_KEY` in the server environment. Lessons must have a transcript of at least 20 characters.

## Stage 56 — AI Voice Learning Tutor (v1.57.0)

- Adds browser-native speech input to the lesson-grounded AI tutor using the Web Speech API when available.
- Adds speech playback for tutor responses through the browser Speech Synthesis API, with per-message replay and an auto-speak toggle.
- Selects speech locale from lesson transcript language (Persian, English, German, Arabic; Persian fallback).
- Keeps audio processing in the browser: microphone audio is not uploaded or persisted by the application. Only the learner's confirmed text question is sent to the existing authenticated tutor endpoint.
- Provides microphone permission/error feedback and a stop control for recognition and playback.
- Browser support and voice availability vary; text chat remains available where voice APIs are unsupported.


## Stage 57 — AI Interactive Language & Pronunciation Lab

- Student language practice area with selectable Persian, English, German and Arabic speech locales.
- Browser speech recognition captures a transcript; browser speech synthesis can read the target phrase.
- Attempts are saved per authenticated student and summarized with average and best transcript-match scores.
- The score measures word coverage between the target phrase and recognized transcript. It is not a phoneme-level or accent-quality pronunciation assessment.
- API: `GET /api/me/language-lab` and `POST /api/me/language-lab/attempts`.
- Browser speech features depend on browser support and microphone permission.


## Stage 58 — AI Adaptive Language Assessment

- Student placement assessment in English, German, Persian and Arabic.
- Eight localized multiple-choice questions across A1–C1 grammar and vocabulary bands.
- Server-side scoring, indicative CEFR band estimate, weak-band feedback and practice recommendations.
- Assessment attempts are persisted per authenticated student in SQLite.
- APIs: `GET /api/me/language-assessment/questions`, `GET /api/me/language-assessment/history`, `POST /api/me/language-assessment/attempts`.
- Results are indicative only, not a certified CEFR assessment; the current version focuses on grammar and vocabulary rather than listening, speaking or writing.


## Stage 59 — AI Language Learning Path & Progress Intelligence

- Personalized 1–12 week language-learning plans for English, German, Persian and Arabic.
- Uses the latest saved placement result for the selected language; defaults to A1 if no assessment exists.
- Goal selection for general learning, conversation, work, exam preparation or study.
- Progress trend from recent assessment attempts and next-level learning recommendations.
- One active saved plan per student; new plans archive the previous active plan.
- APIs: `GET /api/me/language-path` and `POST /api/me/language-path`.
- Plans are guided recommendations; automatic completion tracking and a certified CEFR progression model are not included yet.

## Stage 60 — Smart Learning Scheduler & Habit Tracker (v1.60.0)

- Student-specific weekly study schedule with configurable daily goals and study weekdays.
- Due spaced-repetition reviews are surfaced alongside focused study tasks.
- Study-session logging, recent history, daily goal progress and consecutive-day streaks.
- Task completion and preferences are persisted per student; all endpoints require student authentication.
- The reminder time is stored as an in-dashboard preference only. This stage does not claim to send browser, email or push notifications.

Student API: `GET /api/me/learning-scheduler`, `POST /api/me/learning-scheduler/preferences`, `POST /api/me/learning-scheduler/sessions`, and `POST /api/me/learning-scheduler/tasks/complete`.


## Stage 61 — Smart Notifications & Reminders (v1.61.0)

- Per-user preferences for due-review reminders and daily study-goal reminders.
- Configurable reminder time and quiet hours, including quiet windows that cross midnight.
- Idempotent in-app reminder creation: each review reminder is delivered once per local calendar day, and the daily-goal reminder is delivered at most once per day.
- Reminder generation runs when the authenticated notifications feed is requested; it is not a background worker.
- Notification preference endpoints: `GET /api/me/notification-preferences` and `PUT /api/me/notification-preferences`.
- The notifications feed accepts an optional local wall-clock timestamp via `localNow`; generated reminders remain in-app only. Email, SMS and browser push delivery are not included.


## Stage 62 — Real-time Notification Center (v1.62.0)

- Authenticated Server-Sent Events (SSE) stream for each signed-in user; notification queries are always scoped to the authenticated user.
- New in-app notifications and unread-count changes are delivered without a full page refresh.
- Automatic EventSource reconnection with Last-Event-ID cursor support and periodic keep-alive frames.
- The dashboard displays live connection/reconnection status and refreshes the notification feed when events arrive.
- The stream uses the existing session cookie and requires no third-party real-time service. It polls the local SQLite notification table every three seconds per connected client; this is not a distributed message broker and does not provide email, SMS or Web Push delivery.

Student and authenticated-user API: `GET /api/me/notifications/stream` (Server-Sent Events). Existing notification feed and preference APIs remain available.


## Stage 63 — Notification Delivery & Email Outbox (v1.63.0)

- Students can explicitly opt in to email delivery for important in-app notifications; email delivery is disabled by default.
- Notification emails are queued in the existing SQLite outbox and sent through the configured SMTP transport (Nodemailer).
- Outbox delivery tracks pending, sending, sent and failed states, attempt counts, timestamps and bounded error details.
- Admin-only delivery overview exposes aggregate state and the latest 50 messages; admins can retry eligible failed messages when SMTP is configured.
- SMTP settings are documented in `.env.example`. No SMTP credentials are stored in the database, and no email is sent unless the user opts in.

APIs: `GET/PUT /api/me/notification-delivery-preferences`, `GET /api/admin/notification-delivery`, and `POST /api/admin/notification-delivery/retry`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, and optionally `SMTP_FROM`.


## Stage 64 – Web Push Notifications & PWA

- Per-device opt-in Web Push subscriptions scoped to the authenticated user.
- VAPID delivery using `web-push`; configure `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`.
- New in-app notifications are delivered by a polling worker with a SQLite per-device idempotency ledger. Expired endpoints (404/410) are removed.
- Dashboard controls support permission requests, activation/deactivation, and test notifications.
- Service worker displays push notifications and focuses/navigates the app when clicked.
- Requires HTTPS (except localhost), browser Push API support, valid VAPID keys, and user opt-in. Generate keys using `npx web-push generate-vapid-keys`; keep the private key secret.


## Stage 65 – Offline Learning & Background Sync

- Student dashboard shows online/offline state and the count of pending progress updates.
- The service worker queues only validated `PUT /api/lessons/:id/progress` requests in IndexedDB when the network is unavailable.
- Queued updates are replayed with the authenticated browser session when connectivity returns, using Background Sync where supported and a manual sync action as fallback.
- The existing lesson-progress API remains the source of truth; unrelated API writes are never queued.
- Previously fetched same-origin static resources continue to use the service-worker cache. Offline access to protected video streams and API course content is not implied; those require explicit download support and server-side authorization.


## Stage 66 – Offline Course Video Downloads

- Students can download source videos for lessons in their active enrollments from the dashboard.
- Downloads are stored in a dedicated Cache Storage bucket on the current device; the dashboard shows course size and saved-video counts, checks available storage, and supports clearing downloaded media.
- The service worker serves cached video assets locally, including HTTP byte-range responses required by media players.
- The course player prefers a locally saved video before requesting a fresh signed delivery URL.
- Downloads use short-lived, same-origin signed URLs and are exposed only for active student enrollments. This stage downloads original lesson video files, not HLS renditions, protected course API data, or every course attachment. Keep the course page loaded/open before going offline to continue the current lesson.
- Browser storage can be evicted by the operating system; downloads are device- and browser-specific. HTTPS is required in production.

## Stage 67 — Offline download manager (v1.67.0)

The student offline-learning area now provides a per-lesson download manager. Students can select lessons within an enrolled course, download individual videos or a selected set, inspect each asset's saved state and size, remove a single downloaded video, stop an active download, retry failed downloads, and review the local media cache footprint plus the browser's approximate available storage. Downloads are verified against the server-reported file size before being committed to Cache Storage. The existing same-origin signed video URLs, enrollment authorization, offline playback and byte-range playback remain in place.

Downloads are stored per completed video; interrupted transfers are not resumable and must be started again. Browser storage remains subject to browser/device quota and eviction policies. Use HTTPS in production, and open the course page while online before relying on offline playback.

## Stage 68 — Offline media integrity & storage maintenance (v1.68.0)

- Added an offline-library integrity audit for downloaded lesson videos.
- Detects missing cache entries and files whose stored byte size no longer matches the download manifest.
- Removes invalid manifest records and orphaned cached media without touching valid downloads.
- Displays total managed offline video count and byte usage in the student dashboard.
- The audit is manual and non-destructive toward verified downloads; it does not delete valid offline media.

## Stage 72 — SQLite migration compatibility

The career-profile public sharing migration is now safe for existing SQLite databases. SQLite does not support adding a `UNIQUE` column with `ALTER TABLE`; the migration adds `public_token` as a nullable `TEXT` column and enforces uniqueness with a partial unique index. Existing profile rows and tokens are preserved, multiple private profiles may keep a `NULL` token, and the migration can be executed repeatedly.

If startup previously stopped at `Cannot add a UNIQUE column`, update the application files to this release while keeping your existing `data/` directory and `.env` file. Do not delete or recreate the database. Start the API normally; the idempotent migration will add the missing column and index.
"# ashkan-academy" 
