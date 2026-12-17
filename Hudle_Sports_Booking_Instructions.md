# Hudle Full-Stack Challenge: Sports Venue Booking App

Development instructions derived from the Hudle "Full-Stack Engineer Two-Day Challenge" brief, plus the owner's additional requirements:

1. Backend stays lean: only what NestJS needs, no over-engineering.
2. Frontend is responsive and built for sports venue booking.
3. PostgreSQL database with the necessary tables only.
4. An admin panel is included.
5. Sign up and sign in use username and password.

---

## 1. Goal

Build a sports venue booking application where users can:

- Discover venues (name, sport, location, price)
- Open a venue and view its booking slots for a chosen date
- Select an available slot and book it with basic details
- Never book a slot that is already booked
- View "My bookings" and cancel an upcoming booking

Admins can:

- Add and edit venues
- Create and block slots for each venue
- View all bookings

The app must work on desktop and mobile.

---

## 2. Allowed Stack (from the brief)

| Area | Choice for this project |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind CSS |
| Backend | NestJS (Node.js) + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma (least boilerplate) or TypeORM. Pick one and stick with it. |
| Auth | Username + password, bcrypt hashing, JWT in an httpOnly cookie |
| Tests | Jest (Nest default) for booking logic and auth; optional Playwright for one happy-path flow |
| Run | Docker Compose (Postgres + API + web), optional but recommended |

AI-assisted tools are allowed, so use them, but review all generated code.

---

## 3. Keep It Simple: Scope Rules

- One React app (Vite) for the user site and the admin panel. Admin lives at `/admin` behind a role check. Do not build a separate admin app.
- One NestJS app. No microservices, no message queues, no Redis, no GraphQL.
- No payment gateway. Bookings are confirmed immediately with a "pay at venue" note.
- No email or SMS. Show confirmations on screen.
- No image upload service. Venue image is a URL field.
- No separate roles beyond `USER` and `ADMIN`.
- Time zone: store timestamps as `timestamptz` in UTC, display in the venue's local time (`Asia/Kolkata` for the demo).

---

## 4. Database (PostgreSQL)

Four tables are enough.

### 4.1 `users`

| Column | Type | Notes |
|---|---|---|
| id | serial / uuid, PK | |
| username | varchar(30), UNIQUE, NOT NULL | 3-30 chars, letters, digits, underscore |
| password_hash | varchar(255), NOT NULL | bcrypt, cost 10-12 |
| full_name | varchar(100), NOT NULL | Shown on bookings |
| phone | varchar(15), NOT NULL | Needed for booking details |
| role | enum `USER` / `ADMIN`, default `USER` | |
| created_at | timestamptz, default now() | |

### 4.2 `venues`

| Column | Type | Notes |
|---|---|---|
| id | PK | |
| name | varchar(150), NOT NULL | |
| sport | varchar(50), NOT NULL | e.g. Badminton, Cricket, Football, Tennis |
| city | varchar(100), NOT NULL | |
| address | varchar(255), NOT NULL | |
| price_per_slot | integer (paise or rupees, pick one), NOT NULL | Shown on cards |
| description | text, nullable | |
| image_url | varchar(500), nullable | |
| is_active | boolean, default true | Soft hide instead of delete |
| created_at, updated_at | timestamptz | |

Index: `(sport, city)` for filtering.

### 4.3 `venue_slots`

| Column | Type | Notes |
|---|---|---|
| id | PK | |
| venue_id | FK → venues.id, ON DELETE CASCADE | |
| starts_at | timestamptz, NOT NULL | |
| ends_at | timestamptz, NOT NULL | CHECK (ends_at > starts_at) |
| is_blocked | boolean, default false | Admin can block a slot (maintenance, event) |

Constraints and indexes:

- UNIQUE (venue_id, starts_at): no duplicate slots.
- Index on (venue_id, starts_at) for the day query.

Slots are created by admin (bulk generator: pick a date range and hourly times, one click creates them). Do not generate slots automatically for every day forever.

### 4.4 `bookings`

| Column | Type | Notes |
|---|---|---|
| id | PK | |
| user_id | FK → users.id | |
| slot_id | FK → venue_slots.id | |
| status | enum `CONFIRMED` / `CANCELLED`, default `CONFIRMED` | |
| amount | integer, NOT NULL | Price snapshot at booking time |
| player_name | varchar(100), NOT NULL | Basic details from the booking form |
| player_phone | varchar(15), NOT NULL | |
| created_at | timestamptz | |
| cancelled_at | timestamptz, nullable | |

**Double-booking guard (most important DB rule):**

```sql
CREATE UNIQUE INDEX one_active_booking_per_slot
  ON bookings (slot_id)
  WHERE status = 'CONFIRMED';
```

This partial unique index makes the database itself reject two active bookings for one slot, even under concurrent requests. Cancelled bookings do not block the slot, so the slot becomes free again.

No other tables. Do not add sports, cities, payments, reviews, or audit tables.

---

## 5. Backend (NestJS, Lean)

### 5.1 Modules

| Module | Responsibility |
|---|---|
| `AuthModule` | Sign up, sign in, sign out, current user (`/auth/me`), JWT guard, roles guard |
| `VenuesModule` | Public list and detail; admin create, update, deactivate |
| `SlotsModule` | Admin bulk-create slots, block/unblock slot; public list of slots for a venue and date |
| `BookingsModule` | Create booking, list my bookings, cancel my booking; admin list all bookings |
| `PrismaModule` (or DB module) | Single database connection |

That is the whole backend. Do not create extra layers (no repository pattern on top of Prisma, no CQRS, no event bus).

### 5.2 Auth

- `POST /auth/signup` with `{ username, password, fullName, phone }`
  - Validate username (3-30 chars, `^[a-zA-Z0-9_]+$`), password (min 8 chars), phone (10 digits).
  - Hash password with bcrypt. Never return `password_hash`.
  - Return user, set the auth cookie.
- `POST /auth/signin` with `{ username, password }`
  - Return the same generic error ("Invalid username or password") for unknown user or wrong password.
  - Set httpOnly, SameSite=Lax cookie with JWT (expires in 7 days).
- `POST /auth/signout` clears the cookie.
- `GET /auth/me` returns the current user.
- Guards: `JwtAuthGuard` (reads cookie) and `RolesGuard` (`@Roles('ADMIN')`).
- Seed one admin user with a script (`npm run seed`), credentials from env vars.

### 5.3 Endpoints

Public (no login needed):

| Method | Path | Purpose |
|---|---|---|
| GET | `/venues?sport=&city=` | List active venues, with optional filters |
| GET | `/venues/:id` | Venue details |
| GET | `/venues/:id/slots?date=YYYY-MM-DD` | Slots for that date, each with `available: boolean` |

Logged-in user:

| Method | Path | Purpose |
|---|---|---|
| POST | `/bookings` | Body: `{ slotId, playerName, playerPhone }`. Returns 409 if the slot is taken. |
| GET | `/bookings/me` | My bookings, newest first |
| POST | `/bookings/:id/cancel` | Cancel own booking if slot start time is in the future |

Admin only (`/admin/...`):

| Method | Path | Purpose |
|---|---|---|
| POST | `/admin/venues` | Create venue |
| PATCH | `/admin/venues/:id` | Edit venue (also used to activate/deactivate) |
| POST | `/admin/venues/:id/slots/bulk` | Create slots: `{ date, startHour, endHour, durationMinutes }` |
| PATCH | `/admin/slots/:id` | Block or unblock a slot |
| GET | `/admin/bookings?date=&venueId=` | All bookings with filters |

Keep the response shapes simple and consistent: `{ data }` on success, `{ message, statusCode }` on error.

### 5.4 Booking Logic (the part reviewers check)

Inside `POST /bookings`, in one DB transaction:

1. Load the slot. If it does not exist, return 404.
2. If `is_blocked` is true, return 409 "Slot is not available".
3. If `starts_at` is in the past, return 400.
4. Insert the booking with `amount` copied from the venue's `price_per_slot`.
5. If the insert hits the unique index (Postgres error code `23505`), return 409 "Slot already booked".

Do not do a "check then insert" without the unique index. The index is the real guard. The check in step 4 is only for a clear error message.

Cancellation:

- Only the owner can cancel. Only if status is `CONFIRMED` and `starts_at > now()`.
- Set `status = 'CANCELLED'` and `cancelled_at = now()`. Do not delete the row.

### 5.5 Validation and Errors

- Use `class-validator` DTOs with `ValidationPipe` (`whitelist: true`).
- One global exception filter is enough (Nest's default plus a small mapping for 23505).
- Enable CORS only for the frontend origin, with `credentials: true`. The React app must send requests with `credentials: 'include'` so the auth cookie is included.

### 5.6 Backend Tests (minimum)

Write these if time allows, in priority order:

1. Two concurrent booking requests for the same slot: exactly one succeeds.
2. Cancelled booking frees the slot for a new booking.
3. Signup rejects duplicate username; signin rejects a wrong password.
4. A normal user gets 403 on `/admin/...`.

---

## 6. Frontend (React, Responsive)

### 6.1 Pages

Public and user:

| Route | Page |
|---|---|
| `/` | Home: search bar (sport, city), featured venue cards |
| `/venues` | Venue list with filters (sport, city) |
| `/venues/:id` | Venue details, date picker, slot grid (available vs booked vs blocked) |
| `/signin` | Username + password sign in |
| `/signup` | Username + password sign up |
| `/bookings` | My bookings, with cancel button for upcoming ones (logged in only) |

Admin:

| Route | Page |
|---|---|
| `/admin` | Dashboard: counts of venues, bookings today, upcoming bookings |
| `/admin/venues` | Table of venues, add and edit (form or modal) |
| `/admin/venues/:id/slots` | Pick a date, bulk-create slots, block/unblock slots |
| `/admin/bookings` | Table of bookings, filter by date and venue |

Route protection: a `ProtectedRoute` wrapper calls `/auth/me` and redirects to `/signin` if there is no logged-in user. An `AdminRoute` wrapper also checks role `ADMIN`. The API guards remain the real security; the React checks only control what the user sees.

### 6.2 Booking Flow (UX)

1. User opens a venue, picks a date.
2. Slots render as a grid. Available slots are clickable, booked and blocked ones are disabled and visibly different.
3. Clicking a slot opens a small panel: slot time, price, name and phone prefilled from profile.
4. If not signed in, the user is sent to sign in and returned to the same venue and date.
5. On confirm, show a success state with booking details and a link to My bookings.
6. If someone else took the slot meanwhile, show "This slot was just booked, pick another" and refresh the slot list.

### 6.3 Responsive Requirements

- Mobile first. Design at 360px width, then scale up.
- Breakpoints: below 640px single column; 640-1024px two columns; above 1024px three to four columns for venue cards.
- Navigation: top bar on desktop; hamburger menu on mobile.
- Slot grid: 3 columns on mobile, 4-6 on desktop. Touch targets at least 44px.
- Admin tables: horizontal scroll on small screens, or stack rows as cards below 768px.
- Date picker: native `<input type="date">` is fine. Do not build a custom calendar.
- Test with Chrome DevTools device mode at 360px, 768px, and 1280px before submitting.

### 6.4 Sign Up / Sign In Forms

- Fields: username, password (sign up also: full name, phone, and optionally confirm password).
- Show inline validation errors under each field.
- Show one generic error for wrong credentials.
- Disable the submit button while the request is in progress.

---

## 7. Admin Panel: Required Functions

Only these four things. Do not add analytics, roles management, or CSV export.

1. **Venues:** create, edit, activate/deactivate.
2. **Slots:** bulk create for a date and hour range, block/unblock individual slots.
3. **Bookings:** list all bookings, filter by date and venue, see user name and phone.
4. **Access:** only users with role `ADMIN` can open any `/admin` page or call `/admin/*` endpoints.

---

## 8. Project Structure

```
hudle-booking/
  apps/
    api/                 # NestJS
      src/
        auth/
        venues/
        slots/
        bookings/
        prisma/
        main.ts
      prisma/
        schema.prisma
        seed.ts
      test/
    web/                 # React (Vite)
      src/
        pages/           # home, venues, signin, signup, bookings
        pages/admin/     # admin pages
        routes/          # ProtectedRoute, AdminRoute wrappers
        components/
        lib/api.ts       # one fetch wrapper (credentials: 'include')
  docker-compose.yml
  README.md
```

Monorepo with two folders is enough. Do not add Turborepo or workspaces unless it is already set up.

---

## 9. Environment and Setup

`.env.example` (API):

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hudle
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d
FRONTEND_ORIGIN=http://localhost:5173
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-me-admin
```

`.env.example` (web):

```
VITE_API_URL=http://localhost:4000
```

Commands the README must show:

```
docker compose up -d db
cd apps/api && npm install && npx prisma migrate dev && npm run seed && npm run start:dev
cd apps/web && npm install && npm run dev
```

Docker Compose (bonus): services `db` (postgres:16), `api`, `web`.

---

## 10. Seed Data (for demo and reviewer)

- 1 admin user (from env).
- 3-4 venues across 2 cities and 3 sports (e.g. Badminton in Surat, Football in Ahmedabad, Cricket nets in Surat, Tennis in Vadodara).
- Slots for the next 7 days, 6 AM to 10 PM, one hour each.
- A few pre-existing bookings so the "booked" state is visible on first load.

---

## 11. Two-Day Plan

**Day 1**

1. Set up repo, Postgres, Prisma schema, migrations (2 hours).
2. NestJS: auth (signup, signin, guards) (2 hours).
3. NestJS: venues and slots endpoints, bulk slot creation (2 hours).
4. NestJS: bookings endpoints with unique index and transaction (2 hours).
5. Seed script and backend tests for booking conflict (1-2 hours).

**Day 2**

1. React (Vite) setup, React Router, Tailwind, layout, responsive nav (1.5 hours).
2. Venue list, venue detail, slot grid, booking flow (3 hours).
3. Sign up, sign in, My bookings with cancel (1.5 hours).
4. Admin panel: venues, slots, bookings (2.5 hours).
5. Responsive pass at 360 / 768 / 1280, README, Docker Compose, deploy if time (1 hour).

Build the booking flow before the admin panel. If time runs short, cut bonus items first, never core booking behaviour.

---

## 12. Acceptance Checklist

Before submitting, confirm every item:

- [ ] Venues list shows name, sport, location, price.
- [ ] Venue detail shows slots for a chosen date, with available and booked states.
- [ ] A user can book an available slot with name and phone.
- [ ] A booked slot cannot be booked again, even from two browser tabs at the same time.
- [ ] My bookings lists the user's bookings and can cancel an upcoming one.
- [ ] After cancelling, the slot shows as available again.
- [ ] Sign up and sign in work with username and password; wrong password shows an error.
- [ ] Sign out works and protected pages redirect to sign in.
- [ ] Admin can add and edit venues, create slots, block slots, and view all bookings.
- [ ] A non-admin user cannot open `/admin` or call `/admin` APIs.
- [ ] Everything is usable at 360px width, and on desktop.
- [ ] No passwords or hashes are returned by any API.
- [ ] README has setup steps that work on a clean machine.
- [ ] `.env` is not committed; `.env.example` is.

---

## 13. Bonus (only after the checklist is complete)

In priority order:

1. Automated tests for booking and cancellation (already in 5.6).
2. Docker Compose setup.
3. Deployed version (Render or Railway for the API and Postgres; Vercel or Netlify for the React build).
4. Polished UI: empty states, loading skeletons, toast messages.
5. Short README section on design decisions: why the unique index, why the transaction, how slots are generated.

---

## 14. Things to Avoid (Over-Engineering Checklist)

- Redis caching, queues, websockets for live slot updates.
- Microservices or a separate admin frontend.
- Generic repository and service-interface layers on top of the ORM.
- Payment integration.
- Role-based permission tables beyond `USER` and `ADMIN`.
- Custom calendar component, drag-and-drop slot editing.
- Full-text search or complex filtering beyond sport and city.
- Multi-tenant or multi-city admin scoping.

---

## 15. Submission

Provide:

1. Git repository link (public or invite the reviewer).
2. README with setup, environment variables, seeded admin credentials, and a short list of assumptions.
3. Deployed URL if available.
4. A short note listing what was built, what was intentionally left out, and why.
