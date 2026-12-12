# StagePass — Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte TDD assessment using test-first development across backend and frontend.

## Live demo

- **URL:** https://event-ticket-booking-pv6d4zwhv-aryan6412s-projects.vercel.app/
- **Demo Admin Login:** `admin@example.com` / `Admin@123` *(or register a regular user account on `/register`)*

> Note: The hosted Vercel demo uses an ephemeral SQLite database in `/tmp` seeded automatically on cold start; any new registrations, events, or bookings reset when the serverless instance sleeps.

## Features

- **Authentication & Role Access:** User registration (always non-admin, bcrypt password hashing), JWT login with generic invalid-credential error, `/api/auth/me` profile endpoint, and strict server-side auth/admin dependencies (`401` / `403`).
- **Events Management (Admin CRUD + Seat Restocking):** Admin-only create, edit, delete, and add-seats endpoints with unique `event_code`, UTC `starts_at` normalization, 2-decimal-place `Decimal` pricing (`>= 0`), and `seats_available >= 0`.
- **Upcoming Events & Search Filtering:** Protected event listing sorted soonest first, excluding started events, plus single-row combined `AND` search across text (`name` or `venue`), `category`, date presets/ranges (`date_from` / `date_to`), and price bounds (`min_price` / `max_price`).
- **Ticket Booking & Cancellation:** Ticket-stub UI with booking stepper modal, live total calculation, double-submit lock, atomic seat reservation (zero overselling), `My Bookings` history, and owner-only pre-start cancellation that returns seats once.
- **Booking-Aware Delete Protection:** Deleting an event with existing bookings is blocked (`409 Conflict`), while unbooked events delete cleanly.

## Tech Stack & Architecture

- **Backend:** Python, FastAPI, SQLite, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt, pytest
- **Frontend:** React 19, Vite, Tailwind CSS v4, Vitest, React Testing Library

```text
event-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI app, lifespan table creation, CORS middleware
│   │   ├── config.py       # Pydantic Settings loaded from .env
│   │   ├── database.py     # SQLAlchemy engine, SQLite PRAGMA foreign_keys=ON, get_db
│   │   ├── models.py       # User, Event, Booking models + UTCDateTime + CHECK constraints
│   │   ├── schemas.py      # Request/response validation (StrictInt, 2dp Decimal, UTC)
│   │   ├── auth.py         # bcrypt hashing, JWT auth, /api/auth/* routes & dependencies
│   │   ├── events.py       # /api/events CRUD, /search, and /add-seats routes
│   │   ├── bookings.py     # /api/events/{id}/book, /api/bookings/me, /cancel routes
│   │   └── seed.py         # Idempotent seed script (admin + 4 sample upcoming events)
│   └── tests/              # pytest suite using isolated per-test SQLite files
├── frontend/
│   ├── src/
│   │   ├── lib/            # api.js, auth.jsx, booking.js, search.js, barcode.js, countdown.js, seats.js
│   │   ├── components/     # Navbar, BottomNav, EventCard, BookingModal, CategoryArtwork, Barcode, SkylineFooter
│   │   ├── pages/          # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminPage
│   │   └── __tests__/      # Vitest + Testing Library unit & component tests (7 files, 25 tests)
│   ├── .env.example
│   └── package.json
├── docs/screenshots/       # Verified UI screenshots
├── prompts/                # Unedited AI collaboration transcripts & index
├── .env.example
└── README.md
```

## Setup & Run

### 1. Environment Variables

Copy `.env.example` to `.env` in the repository root and `frontend/.env.example` to `frontend/.env`:

- **Root `.env` variables** (example values from `.env.example`):
  - `DATABASE_URL=sqlite:///./event_booking.db`
  - `JWT_SECRET_KEY=replace-with-a-strong-random-secret-at-least-32-chars`
  - `JWT_ALGORITHM=HS256`
  - `JWT_EXPIRE_MINUTES=60`
  - `ADMIN_NAME=System Admin`
  - `ADMIN_EMAIL=admin@example.com`
  - `ADMIN_PASSWORD=replace-with-strong-admin-password`
  - `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
- **Frontend `frontend/.env` variable** (from `frontend/.env.example`):
  - `VITE_API_URL=http://127.0.0.1:8000`

### 2. Backend Setup, Database Seeding & Run

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate
pip install -r requirements.txt

# Creates SQLite tables if missing and idempotently seeds 1 admin + 4 upcoming events
python -m app.seed

# Start the API server (also runs Base.metadata.create_all on startup)
uvicorn app.main:app --reload
```

**Seeded admin credentials:** `backend/app/seed.py` reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env` (no credentials are hardcoded in Python source). Using `.env.example` values directly creates `System Admin` (`admin@example.com`) with the password configured in `ADMIN_PASSWORD` (`replace-with-strong-admin-password` until you customize `.env`), plus 4 upcoming sample events across `concert`, `conference`, `sports`, and `theatre`.

### 3. Frontend Setup & Run

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Reference

| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Root status check |
| `GET` | `/health` | Public | Health status check |
| `POST` | `/api/auth/register` | Public | Register a new non-admin user (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT (`200`) |
| `GET` | `/api/auth/me` | User JWT | Return logged-in user's profile (`id`, `name`, `email`, `is_admin`) |
| `GET` | `/api/events` | User JWT | List upcoming events (`starts_at > now`), soonest first |
| `GET` | `/api/events/search` | User JWT | Filter upcoming events (`q`, `category`, `date_from`, `date_to`, `min_price`, `max_price`) |
| `POST` | `/api/events` | Admin JWT | Create an event (`409` on duplicate `event_code`) |
| `PUT` | `/api/events/{id}` | Admin JWT | Update an event (`404` unknown id, `409` duplicate `event_code`) |
| `DELETE` | `/api/events/{id}` | Admin JWT | Delete an event (`404` unknown id, `409` if event has bookings) |
| `POST` | `/api/events/{id}/add-seats` | Admin JWT | Atomically add `seats >= 1` to an event |
| `POST` | `/api/events/{id}/book` | User JWT | Atomically book `tickets >= 1` for an upcoming event |
| `GET` | `/api/bookings/me` | User JWT | List logged-in user's bookings, newest first, with event details |
| `POST` | `/api/bookings/{id}/cancel` | User JWT | Owner cancels confirmed booking before start; returns seats atomically |

## Business Rules & Enforcement

- **Unique `event_code`:** Enforced by a `UNIQUE` index on `events.event_code` in SQLite plus explicit `409 Conflict` checks in `POST /api/events` and `PUT /api/events/{id}`.
- **Whole-number tickets and seats:** `BookingCreateRequest.tickets` and `AddSeatsRequest.seats` use Pydantic `StrictInt` with `ge=1`, rejecting `0`, negatives, floats, strings, and booleans with `422`.
- **No booking past events & anti-overselling:** `POST /api/events/{id}/book` performs **one atomic conditional SQL update** inside the transaction (`UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND seats_available >= :n AND starts_at > :now`), never reading-then-writing seats in Python. If `rowcount == 0`, the transaction rolls back and returns `404` (missing), `400` (started), or `409` (insufficient seats). Database `CHECK (seats_available >= 0)` and `CHECK (ticket_price >= 0)` constraints act as the final database guard.
- **Owner-only pre-start cancellation (no double-return):** `POST /api/bookings/{id}/cancel` rejects non-owners (`403`) and started events (`400`), then executes a conditional `UPDATE bookings SET status = 'cancelled' WHERE id = :id AND user_id = :uid AND status = 'confirmed'` (returning `409` if `rowcount == 0`) paired with an atomic seat increment in the same transaction so seats can never be returned twice.
- **Delete protection:** `DELETE /api/events/{id}` rejects events with any bookings (`409 Conflict`) and enforces `ON DELETE RESTRICT` foreign keys on `bookings.user_id` and `bookings.event_id` (`PRAGMA foreign_keys=ON`).

## Screenshots

| Login | Events Dashboard |
| :---: | :---: |
| ![Login page](docs/screenshots/login.png) | ![Events dashboard with ticket-stub cards](docs/screenshots/dashboard.png) |

| Booking Modal | My Bookings |
| :---: | :---: |
| ![Booking modal with stepper and live total](docs/screenshots/booking-modal.png) | ![My Bookings list with cancel option](docs/screenshots/my-bookings.png) |

| Admin Events Table |
| :---: |
| ![Admin events management table](docs/screenshots/admin.png) |

## Test Report

Run backend tests (`cd backend`):
```bash
pytest
```
```text
78 passed, 1 warning in 31.08s
```

Run frontend tests and production build (`cd frontend`):
```bash
npm test
```
```text
 Test Files  7 passed (7)
      Tests  25 passed (25)
   Start at  13:30:19
   Duration  8.41s
```
```bash
npm run build
```
```text
✓ 50 modules transformed.
✓ built in 1.87s
```

## My AI Usage

- **Roles & workflow:** I used **Tonny (Muse by Meta)** for planning, stack and architecture decisions, TDD sequencing, and phase reviews, and **CA (Gemini model, running in the Antigravity platform)** on my PC for writing implementation code and tests from dispatch prompts. I directed both assistants, reviewed the code and UI screenshots, ran verification checks, and made final product and engineering decisions. Commit co-author trailers name the platform (`Antigravity (AI assistant) <antigravity@ai-assistant.local>`) while the model was Gemini; Tonny is Muse by Meta. Full unedited transcripts for both agents are stored in [`prompts/`](prompts/README.md).
- **Reflection:** AI significantly sped up boilerplate setup, repetitive test scaffolding, and building clean Tailwind layouts across all views. I personally caught and corrected issues around git identity metadata, real browser verification, and commit attribution — notably rewriting git history when the assessment PDF's placeholder trailer email (`AI@users.noreply.github.com`) turned out to resolve to an unrelated real GitHub user account, replacing it with non-resolving `.local` emails (`tonny@ai-assistant.local` and `antigravity@ai-assistant.local`). Given more time, I would add automated Playwright CI checks and concurrency stress tests against PostgreSQL alongside SQLite.

## Future Work

Deliberately out of scope for this assessment:
- Payment gateway integration (Stripe/Razorpay checkout and webhook reconciliation)
- Interactive venue seat maps and seat-hold timers
- QR code ticket generation and email/PDF delivery
- Live seat-count updates over WebSockets
