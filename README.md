# Hudle Booking: sports venue booking app

Players find a venue, pick a date, see the slots and book one. Admins manage venues and slots and can see every booking.

**Live:** https://hudle-booking.vercel.app (API on Render; the first request after it has been idle can take about a minute)

- **Frontend:** React 19 (Vite), React Router, Tailwind CSS v4 (`apps/web`)
- **Backend:** NestJS 11 + TypeScript, TypeORM 0.3 (`apps/api`)
- **Database:** PostgreSQL (4 tables)
- **Auth:** username + password, bcrypt, JWT in an httpOnly cookie

## Setup

You need Node 20 or newer and PostgreSQL 14 or newer. Docker is optional; the compose file only runs the database.

```bash
# 1. Database (or point DATABASE_URL at any Postgres you already have)
docker compose up -d db

# 2. API  ->  http://localhost:4000
cd apps/api
cp .env.example .env          # then set JWT_SECRET and ADMIN_PASSWORD
npm install
npm run migration:run         # creates tables, indexes and the double-booking guard
npm run seed
npm run start:dev

# 3. Web  ->  http://localhost:5173
cd apps/web
cp .env.example .env
npm install
npm run dev
```

### Environment variables

`apps/api/.env`

| Variable | Example | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/hudle` | Postgres connection |
| `JWT_SECRET` | long random string | Signs the session token |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | The only origin allowed by CORS |
| `ADMIN_USERNAME` | `admin` | Admin account created by `npm run seed` |
| `ADMIN_PASSWORD` | at least 8 chars | Admin password for the seed |
| `PORT` | `4000` | API port |
| `DATABASE_SSL` | `false` | `true` if the database needs TLS |
| `RUN_SEED` | `false` | Run the seed on start (used on Render) |

`apps/web/.env`

| Variable | Example |
|---|---|
| `VITE_API_URL` | `http://localhost:4000` (direct), or `/api` to use the Vite dev proxy |

### Seeded accounts and data

| Role | Username | Password |
|---|---|---|
| Admin | value of `ADMIN_USERNAME` | value of `ADMIN_PASSWORD` |
| Player | `player1` | `player123` |

The seed creates 4 venues (Badminton and Cricket in Surat, Football in Ahmedabad, Tennis in Vadodara). It adds hourly slots from 6 AM to 10 PM for the next 7 days. Tomorrow it books 6-8 PM at every venue and blocks one slot, so the booked and blocked states show on first load. You can run the seed again safely.

## Deployment (Render + Vercel)

```
browser ──> Vercel (React build)  ──/api/*──>  Render web service (NestJS)  ──>  Render Postgres
```

Vercel serves the React app and forwards `/api/*` to the API (`apps/web/vercel.json`). To the browser, the app and API are on one site, so the `SameSite=Lax` session cookie works in every browser with no third-party cookies and no CORS. Production builds call `/api` (`apps/web/.env.production`).

**1. API and database on Render** (`render.yaml` in the repo root)

1. In Render: **New → Blueprint**, then choose this repo. This creates `hudle-db` (Postgres 16) and `hudle-api` (Node), both in Singapore.
2. When asked, fill in `ADMIN_PASSWORD` (at least 8 characters) and `FRONTEND_ORIGIN` (your Vercel URL; it only matters for direct, non-proxied calls). Render generates `JWT_SECRET` and connects `DATABASE_URL` to the database.
3. On each deploy, `npm run start:render` runs pending migrations, then the seed (because `RUN_SEED=true`), then the API. The seed is idempotent and also adds slots for the next 7 days on each start.
4. Check that `https://<service>.onrender.com/venues` returns JSON.

**2. Web on Vercel**

1. If the Render URL isn't `https://hudle-api.onrender.com`, update the `destination` in `apps/web/vercel.json` and push.
2. In Vercel: **Add New → Project**, import this repo, and set **Root Directory** to `apps/web`. The framework (Vite), build command and output come from `vercel.json`.
   With the CLI instead: `cd apps/web && vercel --prod`.

**Free-tier notes:** a Render free web service sleeps after 15 minutes idle, so the first request after that takes about a minute. Render's free Postgres expires after 30 days. Upgrade it or point `DATABASE_URL` at another Postgres; set `DATABASE_SSL=true` if that host needs TLS.

## What's built

**Players**
- Home page with a sport and city search, plus featured venues
- Venue list filtered by sport and city (the filters are kept in the URL)
- Venue page with a date picker and a slot grid showing available, booked, blocked and past slots
- Booking panel with name and phone filled in from the profile; it shows a confirmation when done
- If you aren't signed in, you sign in first and come back to the same venue, date and slot
- If someone books the slot first, you see "This slot was just booked, pick another" and the grid refreshes
- My bookings: upcoming bookings (which you can cancel) and past or cancelled ones
- Sign up and sign in with inline validation, one generic error for bad credentials, and the button disabled while sending

**Admin (`/admin`)**
- Dashboard: number of venues, today's bookings and upcoming bookings
- Venues: create, edit, activate and deactivate
- Slots: bulk-create over a date range, hour range and slot length (existing slots are skipped); block or unblock single slots; see who booked each slot
- Bookings: every booking, filtered by date and venue, with the player's and the account's name and phone

**Responsive:** designed for 360px first. Slots are in 3 columns on mobile and 4-6 on desktop. Venue cards go from 1 to 2 to 3-4 columns. There's a hamburger menu below 768px. Admin tables turn into cards below 768px. Touch targets are at least 44px.

## API

All responses are `{ data }` on success and `{ message, statusCode }` on error.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/signup`, `/auth/signin`, `/auth/signout` | public |
| GET | `/auth/me` | signed in |
| GET | `/venues?sport=&city=`, `/venues/:id`, `/venues/:id/slots?date=YYYY-MM-DD` | public |
| POST | `/bookings` (409 if the slot is taken) | signed in |
| GET | `/bookings/me` | signed in |
| POST | `/bookings/:id/cancel` | owner of the booking |
| GET/POST/PATCH | `/admin/venues`, `/admin/venues/:id` | admin |
| GET | `/admin/venues/:id/slots?date=` | admin |
| POST | `/admin/venues/:id/slots/bulk` `{ date, endDate?, startHour, endHour, durationMinutes }` | admin |
| PATCH | `/admin/slots/:id` `{ isBlocked }` | admin |
| GET | `/admin/bookings?date=&venueId=`, `/admin/stats` | admin |

## Database and migrations

The schema lives in four TypeORM entities (`src/**/*.entity.ts`). Schema changes only go through migrations in `src/database/migrations`; `synchronize` is off.

```bash
npm run migration:run                                        # apply pending migrations
npm run migration:revert                                     # undo the last one
npm run migration:generate -- src/database/migrations/Name   # diff entities against the DB into a new migration
```

The CLI and the seed script use `src/database/data-source.ts`, which reads `apps/api/.env`.

## Design decisions

**Double booking is prevented by the database.** The init migration adds a partial unique index:

```sql
CREATE UNIQUE INDEX one_active_booking_per_slot ON bookings (slot_id) WHERE status = 'CONFIRMED';
```

Postgres itself rejects a second confirmed booking for a slot, even when two requests arrive at the same moment. A cancelled booking doesn't count, so cancelling frees the slot and the row stays as history. The API turns the unique violation (Postgres `23505`) into `409 Slot already booked`. During development, 10 simultaneous requests for one slot returned exactly one `201` and nine `409`s. It is declared on the `Booking` entity (`@Index(..., { unique: true, where: ... })`), so it's part of the generated migration and doesn't drift.

**Why a transaction.** `POST /bookings` loads the slot, checks that it isn't blocked, that the venue is active and that the slot hasn't started, then inserts the booking with the venue's current price as `amount`. All of this happens in one transaction. The checks only give clearer error messages; the index is what actually stops double booking.

**How slots are made.** Admins create slots on purpose with the bulk generator. Slots aren't generated forever in the background. `UNIQUE (venue_id, starts_at)` makes the generator safe to run again (`INSERT ... ON CONFLICT DO NOTHING`), and that constraint also serves as the index for the day query.

**Time zones.** Timestamps are stored as `timestamptz` in UTC. Dates from the UI (`YYYY-MM-DD`) mean calendar days in the venue's time zone, `Asia/Kolkata`. The API turns them into UTC ranges, and the UI shows times in IST whatever the viewer's own zone is.

**Auth.** `password_hash` is `select: false` on the entity, so it's only loaded by the one sign-in query that asks for it. The JWT sits in an httpOnly, `SameSite=Lax` cookie (`Secure` in production). The guard loads the user from the database on every request, so role changes take effect immediately. Signin returns the same message for an unknown user and a wrong password. No response ever includes `password_hash`. The React route guards only decide what to show; the API guards are the real security.

## Assumptions

- Prices are whole rupees. Payment happens at the venue, so there's no payment step.
- Usernames are stored in lowercase and matched case-insensitively.
- Phone numbers are 10-digit Indian mobile numbers.
- All venues use IST (the demo has only Indian cities).
- A player can cancel only their own confirmed bookings, and only before the slot starts.
- Deactivated venues are hidden from players but kept for admins and old bookings. Nothing is hard-deleted.
- Admins can block a slot that's already booked. The booking stays, and the block applies once the booking is cancelled.

## Left out on purpose

- **Out of scope for the brief:** payments, email/SMS, image uploads (the image is a URL field), Redis, websockets, a separate admin app, and roles beyond `USER`/`ADMIN`.
- **Not done yet:** automated tests (Jest and Playwright), and a full Docker Compose setup for api and web. The compose file only runs Postgres for local development.
