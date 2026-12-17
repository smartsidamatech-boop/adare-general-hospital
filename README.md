# Adare General Hospital — Digital Hospital Platform

Full-stack hospital management and patient-service platform for
**Adare General Hospital, Hawassa, Sidama Region, Ethiopia**.

```
adare-platform/
├── web/                    React 19 + Vite SPA (public site, portal, staff app)
│   ├── src/pages/          Home, Services, Doctors, Departments, About, News,
│   │                       Appointment, Contact, Emergency, HealthEducation,
│   │                       Portal (patient), Staff (receptionist/finance/admin/CMS)
│   ├── src/components/     Layout (header/nav/footer/search/theme/language)
│   └── src/lib/            api.js (client + token refresh + SSE), i18n.js (6 languages)
├── server/                 Node 22+ + Express REST API
│   ├── src/routes/         auth, public, appointments, patients, payments, admin
│   ├── src/                config, db (pg pool + tx + reference counters),
│   │                       auth (JWT/refresh/RBAC/lockout/audit), notify (SSE + providers)
│   ├── db/                 Numbered PostgreSQL schema, seed, and feature migrations
│   ├── scripts/            seed-dev.js (dev accounts), create-admin.js (production)
│   ├── docs/openapi.json   Swagger/OpenAPI 3 documentation
│   └── .env.example        environment template (never commit real secrets)
├── tests/e2e.sh            64 end-to-end workflow tests
├── docker-compose.yml      postgres + api + nginx
├── Dockerfile              multi-stage build (SPA → API image)
└── nginx/adare.conf        reverse proxy with SSE + security headers
```

## Quick start (development)

```bash
# database
sudo -u postgres psql -c "CREATE USER agh WITH PASSWORD '...'" \
                     -c "CREATE DATABASE adare_platform OWNER agh"

# server
cd server && cp .env.example .env   # fill DATABASE_URL + secrets
npm install && npm run migrate && npm run seed && npm start

# web (dev mode w/ proxy)  — or `npx vite build` and the API serves dist/
cd web && npm install && npx vite
```

`npm run seed` is for development only. Never run it in production; create the first staff account with `scripts/create-admin.js`. To create or reset a super administrator, use `scripts/set-admin.js` with `ADMIN_USERNAME` and `ADMIN_PASSWORD` set in the process environment. Run it only against the intended database over a private connection; never put passwords in source code or command-line arguments.

## Node buildpack deployment

The root npm workspace builds the React app and starts the API as one service.
Run `npm ci`, `npm run build`, then `npm start`. For managed PostgreSQL databases
that assign an isolated schema, set `DATABASE_SCHEMA` to that existing schema;
the API and migrations use it as their PostgreSQL search path. Production also
requires a dedicated 64-character hexadecimal `PASSPORT_ENCRYPTION_KEY`. Keep
that key stable and backed up; losing it prevents decrypting stored passport
images.

## Production (Docker)

```bash
export DB_PASSWORD=… JWT_SECRET=… REFRESH_TOKEN_SECRET=…
docker compose up -d --build
docker compose exec api node scripts/create-admin.js admin "Hospital Administrator"
```

To create or reset a super administrator, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` securely in the app environment, then run `node scripts/set-admin.js` from `server/`.

### Resetting a production admin with GitHub Actions

The manually triggered **Reset production admin password** workflow resets an
existing super-admin only; it refuses to create an account. Configure the
`production-admin-reset` GitHub Environment with these secrets:

- `ALETCLOUD_PROD_DATABASE_URL`: externally reachable AletCloud PostgreSQL URL
  with TLS verification enabled (do not use the internal `.svc.cluster.local` host).
- `ALETCLOUD_PROD_JWT_SECRET` and `ALETCLOUD_PROD_REFRESH_TOKEN_SECRET`.
- `PROD_ADMIN_RESET_PASSWORD`: the new password, at least 10 characters.

Restrict the environment to the `main` branch and enable required reviewers.
Run the workflow on `main`, enter the existing super-admin username, and choose
`RESET_PRODUCTION_ADMIN` for confirmation. After a successful run, delete
`PROD_ADMIN_RESET_PASSWORD` from the GitHub Environment secrets. The workflow
does not print the password.

## Development

`npm run seed` creates local development accounts with random passwords and prints
each new password once. Store them in `.dev-accounts.md` (ignored by Git); existing
accounts are not reset by the seed script.

## Key API endpoints (full docs: `/api/docs/openapi.json`)

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/login` · `/register` · `/refresh` · `/logout` | JWT auth, rotating refresh cookie |
| `POST /api/auth/password-reset/request` · `/confirm` | Rate-limited, one-time administrator reset link by email |
| `GET /api/services` · `/doctors` · `/departments` · `/leaders` · `/news` · `/health-articles` · `/search` · `/settings` | Public content (database-driven) |
| `POST /api/appointments` → `AGH-APT-…` | Real booking; `GET /status`, staff `GET`/`PATCH` workflow |
| `/api/admin/vaccine-stock/*` · `/api/admin/nursing/daily-reports` | Vaccine inventory, transfers, and nursing reports |
| `GET/PATCH /api/patients/me` | Patient portal |
| `POST /api/payments` → `AGH-PAY-…` | Payment submission; finance verify/refund; CSV export |
| `GET /api/admin/dashboard` · `/users` · `/news` · `/audit` · `/reports/*` · `/settings` | Staff dashboards + CMS |
| `GET /api/events` | SSE real-time stream (appointments, payments, notifications) |
| `GET /api/health` | Health check |

## Appointment lifecycle
`PENDING → CONFIRMED → CHECKED_IN → IN_CONSULTATION → COMPLETED`
with `RESCHEDULED`, `CANCELLED`, `REJECTED`, `NO_SHOW`; all transitions
server-guarded (409 on invalid), recorded in `appointment_status_history`,
audited, SSE-broadcast, and notified to patient + SMS queue.

## Payment lifecycle
`PENDING → PROCESSING → SUCCESSFUL | FAILED | CANCELLED`, `SUCCESSFUL → REFUNDED`.
Every change appends to `payment_transactions`. No provider configured ⇒
manual finance verification only — nothing is ever fake-confirmed.

## Security checklist (implemented)
- bcrypt password hashing (cost 11) + automatic rehash path
- JWT access (15 min) + rotating refresh tokens (HTTP-only, SameSite, path-scoped cookie)
- Account lockout: 5 failures → 15 min lock; per-route rate limiting
- Passport images are encrypted with AES-256-GCM before being stored in PostgreSQL
- Administrator recovery uses hashed, single-use 15-minute tokens and rate limits
- RBAC enforced server-side on every protected endpoint (401/403)
- 100 % parameterized SQL (pg), zod validation on every input
- HTML sanitizer (allow-list) for CMS bodies — script/iframe/event-handler stripping
- helmet security headers + CSP; generic error messages (no stack traces/SQL)
- Audit log: user, role, action, entity, result, IP, timestamp
- Secrets only in `.env` (template provided); SMS/payment/AI providers are
  config-dependent interfaces — never simulated

## Backups
```bash
# nightly cron
0 2 * * * docker compose exec -T db pg_dump -U agh adare_platform | gzip > /backups/agh-$(date +\%F).sql.gz
# retention
0 3 * * * find /backups -name 'agh-*.sql.gz' -mtime +30 -delete
# restore
gunzip < backup.sql.gz | docker compose exec -T db psql -U agh adare_platform
```

## Ethiopian context
- Phone validation accepts `09…` / `+2519…` formats
- Canonical dates stored as ISO/UTC in PostgreSQL; Ethiopian-calendar
  presentation can be layered in the UI without touching stored data
- Languages: English, Amharic, Afaan Oromoo, Sidaamu Afoo, Arabic (RTL), French
- Payment methods: Telebirr, bank transfer, card, cash, CBHI — providers pluggable

## Remaining configuration-dependent integrations (clean interfaces, no fakes)
| Integration | Where | Behaviour when unconfigured |
|---|---|---|
| SMS provider | `server/src/notify.js` → `sendSms()` | Logged as skipped; nothing marked sent |
| Email/SMTP | `.env` `SMTP_*` | Disabled until authenticated SMTP is configured; admin recovery requires a verified sender |
| Telebirr gateway | `payments` provider_ref + manual verification | Finance verifies manually |
| Object storage | `.env` `STORAGE_*` | Local `storage/` directory |
| Maps API | Contact page uses OpenStreetMap links | Works without key |

### Administrator password recovery

The staff sign-in page's **Forgot password?** flow resets only the active
`super_admin` account named by `ADMIN_PASSWORD_RESET_USERNAME` (default `Admin`).
The one-time link expires after 15 minutes and is sent to
`ADMIN_PASSWORD_RESET_EMAIL` (default `smartsidama.tech@gmail.com`). Configure
`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and
`SMTP_FROM`, and set `PUBLIC_BASE_URL` to the public HTTPS site URL. For Gmail,
use an App Password and a Gmail sender address (or verified alias); store it
only in deployment secrets or the local ignored `.env`, never in source control
or chat.

## Leadership Heritage Carousel (homepage)

Premium "From Adare Primary Hospital to Adare General Hospital" section:
3-up coverflow carousel (center manager dominant at scale 1.05, neighbours
0.82/65 % opacity, ±2 peek), infinite modular loop with no rewind jump,
5 s autoplay pausing on hover/touch/focus/interaction (resumes after 5 s),
pointer drag/swipe with 60 px threshold, ArrowLeft/Right/Home/End keys,
dots, aria-live info card, `cubic-bezier(0.22,1,0.36,1)` transform/opacity
animation, `prefers-reduced-motion` fallback, and a 1954 → current-leadership
historical timeline (no invented years).

Photos are the **real hospital-provided portraits** — baked-in name banners
cropped out, faces untouched — served as WebP + JPEG from
`/uploads/leaders/*` with 30-day immutable cache; only the active slide
loads eagerly.

### Leadership API (CMS-managed, audited)
| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/leadership` | public | Active leaders (drives the carousel) |
| `GET /api/leadership?all=1` | staff | Full list incl. hidden (CMS) |
| `GET /api/leadership/:id` | public | Single leader |
| `POST /api/leadership` | content_manager+ | Add leader |
| `PATCH /api/leadership/:id` | content_manager+ | Edit / reorder / `is_current` (exclusive) / show-hide |
| `DELETE /api/leadership/:id` | content_manager+ | Soft-hide (history preserved) |
| `POST /api/leadership/:id/photo` | content_manager+ | Upload portrait (magic-byte validated JPEG/PNG/WebP) |

Staff app → **Leadership** view provides the full admin UI
(add, edit, photo upload, mark current, ordering, hide/show).

### Yellow Fever and vaccine workflows

Yellow Fever appointment requests can include passport details and an image.
Passport images are encrypted in PostgreSQL and require the production
`PASSPORT_ENCRYPTION_KEY`; retain that key securely for as long as encrypted
documents exist. Pharmacy staff can track vaccine batches and transfers, while
authorized nursing staff submit daily activity reports. DHIS2 submission is
optional and requires configured data-set, organization-unit, element mappings,
and credentials.

### HR educational credentials

The staff app's **Staff credentials** view is restricted to HR and hospital
administrators. It reads credential records from PostgreSQL and supports
search, filters, summaries, profile inspection, and filtered CSV export.
Authorized administrators can import a JSON array of credential records or a
grouped employee report using **Import / update JSON** (up to 2 MB and 5,000
credential records). Grouped reports are flattened into one row per education
credential with stable record IDs; supported document links remain available
in the restricted record view. Each flat record must have
a unique positive integer `id`; records with matching IDs are updated, while
existing records omitted from an upload are preserved. Each record may include
staff name, student ID, institution, education, study, and audit fields.

The HR data file is intentionally excluded from source control. Import it from
the restricted staff interface after deployment; do not commit personnel data
or place it in public assets.

### Adare AI

Adare AI serves guided hospital information without an external provider. To
enable Gemini-backed answers, set `GEMINI_API_KEY` in the backend's secure
environment configuration (never in a `VITE_` variable or source file). The
Gemini assistant can provide general health education, but must not diagnose,
interpret an individual's symptoms, or recommend treatment or medication.
Possible emergencies receive deterministic guidance to seek care at the
Emergency & Trauma Unit or call 046 221 1661. Without Gemini configured, the
assistant continues to provide guided hospital information, but does not
generate health education. Visitors are warned not to share private health
information.
