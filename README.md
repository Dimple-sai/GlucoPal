# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings a day
(Morning fasting, After breakfast, After lunch, After dinner) and views daily,
month-to-date and previous-month reports.

**Stack:** Node.js + Express API · PostgreSQL · React (Vite) · JWT auth with bcrypt-hashed passwords.

## Features

- Sign up / log in (bcrypt password hashing, JWT sessions). Users only ever see their own readings.
- Add, view, edit and delete readings with validation (clear messages in the UI):
  value required · whole number 40–600 · one reading per slot per day · max 4 per day · no future dates.
- Reports: highest, lowest, average (1 decimal) and count, with an empty state.
  Daily (also lists each reading), Month-to-date, and Previous month.
- **Bonus done:** pagination on `GET /readings`, line chart (Recharts), `docker-compose.yml`,
  React Testing Library tests for the reading form.

## Project structure

```
backend/   Express API (src/routes, src/utils, src/db) + tests
client/    React app (src/pages, src/components, src/utils) + tests
docker-compose.yml, .env.example
```

## Prerequisites

- Node.js 18+ (20 recommended) and npm
- PostgreSQL 14+ (or Docker, which can run it for you)

## 1. Install

```bash
cd backend && npm install
cd ../client && npm install
```

## 2. Environment variables

```bash
cp backend/.env.example backend/.env      # then edit backend/.env
```

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | – | PostgreSQL connection string |
| `JWT_SECRET` | yes | – | Secret for signing login tokens (use a long random string) |
| `JWT_EXPIRES_IN` | no | `7d` | Token lifetime |
| `BCRYPT_ROUNDS` | no | `10` | bcrypt cost factor |
| `PORT` | no | `4000` | API port |
| `CORS_ORIGIN` | no | `http://localhost:5173` | Frontend origin allowed by CORS |
| `APP_TIMEZONE` | no | `Asia/Kolkata` | Time zone used to decide what "today" is (future-date check) |
| `TEST_DATABASE_URL` | no | – | Separate DB for integration tests (**tables are wiped**) |

Frontend (`client/.env.example`): `VITE_API_URL` is optional. In development Vite proxies `/api` to `localhost:4000`.

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## 3. Set up the database

**Option A – Docker (easiest):**
```bash
docker compose up -d db
```
This creates a `sweety` database (user/password `sweety`/`sweety`) matching `backend/.env.example`.
For the integration tests, also create the test database:
```bash
docker compose exec db createdb -U sweety sweety_test
```

**Option B – local PostgreSQL:**
```bash
createdb sweety
createdb sweety_test     # optional, for tests
```
Then update `DATABASE_URL` in `backend/.env`.

**Create the tables, then add demo data:**
```bash
cd backend
npm run db:migrate
npm run db:seed
```
The seed creates **demo@sweety.app / Demo@1234** with sample readings for the previous and current month.

## 4. Run

```bash
# terminal 1 – API on http://localhost:4000
cd backend && npm run dev        # or: npm start

# terminal 2 – web app on http://localhost:5173
cd client && npm run dev
```

### Run everything with Docker
```bash
cp .env.example .env             # set JWT_SECRET
docker compose up --build        # app at http://localhost:8080
docker compose exec api node src/db/seed.js
```

## 5. Run the tests

```bash
cd backend && npm test           # unit tests; DB integration tests run if TEST_DATABASE_URL is set
cd client  && npm test           # React Testing Library + validation tests
```

Backend tests cover validation rules, date-range logic (month-to-date, previous month incl. leap year and
January), report statistics, and (with a DB) auth, ownership, duplicate/limit rules, edit/delete and reports.

## API reference

Base URL `http://localhost:4000/api`. All endpoints except `register`, `login` and `health` need the header
`Authorization: Bearer <token>`. Errors look like `{ "error": "message", "errors": { "field": "message" } }`.

### Auth
| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` (password ≥ 8 chars) | `201 { token, user }` |
| POST | `/auth/login` | `{ email, password }` | `200 { token, user }` |
| GET | `/auth/me` | – | `200 { user }` |

### Readings
| Method | Path | Notes |
|---|---|---|
| GET | `/readings` | Query: `date`, or `from` + `to`; `page` (default 1), `limit` (default 20, max 200), `order=asc\|desc`. Returns `{ data, page, limit, total, totalPages }` |
| GET | `/readings/:id` | `{ reading }` or 404 |
| POST | `/readings` | Body `{ date: "YYYY-MM-DD", slot, value }` → `201 { reading }` |
| PUT | `/readings/:id` | Same body → `200 { reading }` |
| DELETE | `/readings/:id` | `204` |

`slot` is one of `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.
Validation errors return `400`; duplicate slot / 4-per-day violations return `409`.

### Reports (`?date=YYYY-MM-DD`, defaults to today, future dates rejected)
| Method | Path | Range |
|---|---|---|
| GET | `/reports` | All three below in one response |
| GET | `/reports/daily` | The selected date (also returns `readings`) |
| GET | `/reports/month-to-date` | 1st of the month → selected date |
| GET | `/reports/monthly` | The whole previous month |

Each report: `{ type, range: {from, to}, count, highest, lowest, average, isEmpty }`
(`highest`/`lowest`/`average` are `null` when empty).

### Other
`GET /health` → `{ "status": "ok" }`

## Screenshots / demo

Add your screenshots or screen recording here (or link to them) before submitting:
`docs/screenshots/` – login, dashboard, validation errors, reports, chart.

## Notes

**Assumptions**
- A "day" is decided in `APP_TIMEZONE` (default Asia/Kolkata), so a patient at 1 AM isn't blocked from logging "today".
- "Previous month" means the calendar month before the **selected** date's month (selected 15 Oct → 1–30 Sep).
- Month-to-date and monthly reports include every reading in range; the average is rounded to 1 decimal.
- Because slots are unique per day, the "max 4 per day" rule can only trigger if the slot rule is bypassed; both
  are still checked in the API, and the database enforces the unique slot constraint (this also handles race conditions).
- When a duplicate slot is attempted the "already have a … reading" message takes priority over the "max 4" message.
- Email is the unique login (case-insensitive). Passwords must be 8–72 characters (bcrypt's limit is 72 bytes).
- The JWT is kept in `localStorage` for simplicity.
- Report/reading dates are plain `YYYY-MM-DD` strings to avoid time zone shifts.

**What I'd improve with more time**
- Move the JWT to an httpOnly cookie and add refresh tokens, rate limiting on login, and password reset.
- Wrap "check then insert" in a transaction with row locking instead of relying on the unique constraint for races.
- Add migrations tooling (e.g. node-pg-migrate) rather than a single `schema.sql`.
- Pagination controls in the UI, CSV/PDF export, and clearer visual indicators for high/low values (with guidance from a clinician).
- More end-to-end tests (Playwright) and CI on every push.
- Bonus items not done: Redis caching, BullMQ reminder job, doctor role.
