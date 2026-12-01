# Running the Adare Platform in VS Code

## What you need installed on your computer

| Tool | Version | Download |
|---|---|---|
| Node.js | 22 or newer | https://nodejs.org (LTS) |
| PostgreSQL | 14 or newer | https://www.postgresql.org/download/ (Windows: EDB installer) |
| VS Code | latest | https://code.visualstudio.com |
| Git (optional) | any | https://git-scm.com |

> **Windows tip:** during PostgreSQL installation remember the password you set
> for the `postgres` superuser — you need it once, in step 2.

---

## Step 1 — Open the project

1. Copy the `adare-platform` folder to your computer.
2. In VS Code: **File → Open Folder…** → select `adare-platform`.
3. Open the integrated terminal: **Terminal → New Terminal** (`` Ctrl+` ``).

---

## Step 2 — Create the database (one time)

Open a terminal that can run `psql` (Windows: "SQL Shell (psql)" from the Start
menu, or add PostgreSQL's `bin` folder to PATH; macOS/Linux: any terminal).

```sql
-- connect as the postgres superuser, then:
CREATE USER agh WITH PASSWORD 'choose-a-unique-local-password';
CREATE DATABASE adare_platform OWNER agh;
```

Then load the schema + data (run from the project folder):

```bash
# Windows (SQL Shell or after adding psql to PATH)
psql -U postgres -d adare_platform -f server/db/001_schema.sql
psql -U postgres -d adare_platform -f server/db/002_seed.sql
psql -U postgres -d adare_platform -f server/db/003_leadership.sql
psql -U postgres -d adare_platform -f server/db/004_campaign.sql
psql -U postgres -d adare_platform -f server/db/005_years_ec.sql
psql -U postgres -d adare_platform -f server/db/006_real_doctors.sql
psql -U postgres -d adare_platform -c "GRANT ALL ON ALL TABLES IN SCHEMA public TO agh; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO agh;"
```

(macOS/Linux: prefix with `sudo -u postgres` instead of `-U postgres` if needed.)

---

## Step 3 — Configure the server

Copy `server/.env.example` to `server/.env`. Set `NODE_ENV=development` and
`SECURE_COOKIES=0`, then replace every placeholder with your local database
password and long random secrets. Never commit `server/.env`.

In production, set `PASSPORT_ENCRYPTION_KEY` to a dedicated 64-character
hexadecimal key in the host's secret settings. Keep it stable and backed up;
losing it prevents decrypting stored passport images. Do not commit the key.

To enable administrator password recovery, configure authenticated SMTP with
`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and
`SMTP_FROM`. Set `ADMIN_PASSWORD_RESET_EMAIL` to the recovery mailbox and
`PUBLIC_BASE_URL` to the site's HTTPS URL. For Gmail, use an App Password and
a verified Gmail sender address; store the password only in `.env` or hosting
secrets.

---

## Step 4 — Install dependencies & seed accounts

In the VS Code terminal:

```bash
cd server
npm install
npm run migrate              # applies numbered database migrations
npm run seed                 # creates dev staff accounts; development only
cd ../web
npm install
```

*(Or run VS Code tasks: **Terminal → Run Task…** → tasks 1, 2, 3.)*

---

## Step 5 — Run it

**Option A — two dev servers (recommended while coding, gives hot reload):**

Terminal 1:
```bash
cd server && npm start                # API on http://localhost:4000
```

Terminal 2:
```bash
cd web && npx vite                    # site on http://localhost:5173 (proxies /api to 4000)
```

Open **http://localhost:5173** in your browser.

**Option B — single server (production-style):**

```bash
cd web && npx vite build              # builds web/dist
cd ../server && node src/index.js     # serves API + built site
```

Open **http://localhost:4000**.

*(Or **Terminal → Run Task… → "Run both (API + web dev)"**.)*

---

## Step 6 — Sign in

| Where | URL | Account |
|---|---|---|
| Public site | `/` | no login needed |
| Patient portal | `/portal` | register with any phone + password |
| Staff app | `/staff` | `admin` / password printed once by the seed command |

---

## Debugging in VS Code

- Press **F5** → "Debug API server" (breakpoints in `server/src/**` work).
- Frontend: run task 5, then use the browser DevTools, or install the
  "JavaScript Debugger" browser launch config if you prefer breakpoints in VS Code.

## Everyday commands

| What | Where | Command |
|---|---|---|
| Run API | `server/` | `node src/index.js` |
| Run web w/ hot reload | `web/` | `npx vite` |
| Production build | `web/` | `npx vite build` |
| Re-seed dev accounts | `server/` | `node scripts/seed-dev.js` |
| Create/reset production super admin | `server/` | Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` securely, then run `node scripts/set-admin.js` against the intended private database |
| E2E tests (Linux/WSL/Git Bash) | project root | Export staff passwords from the seed output as `TEST_ADMIN_PASSWORD`, `TEST_RECEPTION_PASSWORD`, `TEST_FINANCE_PASSWORD`, and `TEST_CONTENT_PASSWORD`, then run `bash tests/e2e.sh` |
| Create production admin | `server/` | `node scripts/create-admin.js admin "Full Name"` |

## Common problems

| Symptom | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL isn't running — start the service (Windows: services.msc → postgresql; macOS: `brew services start postgresql`) |
| `password authentication failed for user "agh"` | Recreate the user/password from Step 2, or fix `DATABASE_URL` in `server/.env` |
| `relation "users" does not exist` | You skipped the migration files in Step 2 — run all six `.sql` files in order |
| Port 4000/5173 already in use | Change `PORT` in `server/.env` / `server.port` in `web/vite.config.js` |
| Photos 404 | Ensure `server/storage/uploads/leaders` and `.../news` folders came with the project copy |
| `bash tests/e2e.sh` fails on Windows | Use Git Bash or WSL; the test script also needs local `psql` access for its reset step |
