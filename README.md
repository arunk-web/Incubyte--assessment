# 🎟️ Event Ticket Booking System

A full-stack event ticket booking application built as a TDD kata. Users register, browse and search upcoming events, book tickets, and cancel their bookings. Admins manage events and seat inventory.

- **Backend:** Python 3.10+, FastAPI, SQLAlchemy, SQLite, JWT auth, pytest
- **Frontend:** React 18, Vite, Tailwind CSS, React Router

---

## Features

**Users**
- Register and log in (JWT-protected API)
- View upcoming events, search by name, venue, category, date range and price range
- Book tickets (choose the quantity); the Book button is disabled for sold-out or started events
- "My Bookings" page with cancel for bookings that can still be cancelled

**Admins**
- Create, update and delete events
- Add seats to an existing event
- Admin pages are hidden from regular users, and the API enforces the role on every admin route

**Business rules enforced by the backend**
- Event codes are unique (duplicate → `409` with a clear message)
- Ticket count must be a whole number ≥ 1 and must not exceed seats available (invalid → `400`/`422`, seats unchanged)
- Past events cannot be booked
- Each booking stores user, event, tickets, total price (price at booking time × tickets), booking time and status (`confirmed` / `cancelled`)
- Only the booking owner can cancel, only before the event starts, and only once; cancelling returns the seats
- Seat reservation is atomic (a conditional `UPDATE`), so two users cannot oversell the last seat

---

## Project Structure

```
event-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── main.py            # App factory, CORS, error handling, startup
│   │   ├── config.py          # Environment-based settings
│   │   ├── database.py        # SQLAlchemy engine and session
│   │   ├── models.py          # User, Event, Booking tables
│   │   ├── schemas.py         # Pydantic request/response contracts
│   │   ├── security.py        # Password hashing and JWT
│   │   ├── deps.py            # Auth dependencies (current user, admin check)
│   │   ├── errors.py          # Domain exceptions → HTTP status codes
│   │   ├── seed.py            # Creates the admin account from env vars
│   │   ├── services/          # Business logic (events, bookings)
│   │   └── routers/           # HTTP endpoints (auth, events, bookings)
│   ├── tests/                 # pytest suite (auth, events, bookings)
│   ├── requirements.txt
│   └── pytest.ini
├── frontend/
│   ├── src/
│   │   ├── pages/             # Login, Events, MyBookings, Admin
│   │   ├── components/        # Navbar, EventCard, BookModal, EventForm
│   │   ├── auth.jsx           # Auth context (user + token)
│   │   ├── api.js             # fetch wrapper
│   │   └── utils.js           # Date/price formatting
│   └── package.json
├── prompts/                   # AI chat history (see "My AI Usage")
└── README.md
```

---

## API Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account, returns JWT |
| POST | `/api/auth/login` | Public | Log in, returns JWT |
| GET | `/api/events` | User | List upcoming events |
| GET | `/api/events/search` | User | Search: `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/{id}` | Admin | Update event (partial) |
| DELETE | `/api/events/{id}` | Admin | Delete event (blocked if it has active bookings) |
| POST | `/api/events/{id}/book` | User | Body `{ "tickets": 2 }` |
| POST | `/api/events/{id}/add-seats` | Admin | Body `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | My bookings |
| POST | `/api/bookings/{id}/cancel` | Owner | Cancel a booking |

Interactive API docs are available at `http://localhost:8000/docs` once the backend is running.

---

## Setup & Run Locally

### Prerequisites
- Python 3.10 or newer
- Node.js 18 or newer and npm

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Optional but recommended: create an admin account at startup
export ADMIN_EMAIL=admin@example.com
export ADMIN_PASSWORD=admin12345
export JWT_SECRET=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

uvicorn app.main:app --reload --port 8000
```

On Windows PowerShell, use `$env:ADMIN_EMAIL="admin@example.com"` style instead of `export`.

The SQLite database file `tickets.db` is created automatically on first run. To use another database, set `DATABASE_URL` (for example `sqlite:///./other.db`).

Environment variables (see `backend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./tickets.db` | Database connection string |
| `JWT_SECRET` | dev placeholder | Signing key for tokens. **Set this in any real deployment** |
| `JWT_EXPIRE_MINUTES` | `1440` | Token lifetime |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | unset | Admin account created or promoted at startup |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed frontend origins |

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` requests to the backend on port 8000.

To make an admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the backend, then log in with those credentials. Admin events and seats can then be managed from the **Admin** tab.

---

## Running the Tests

```bash
cd backend
source .venv/bin/activate
python -m pytest                        # run the suite
python -m pytest --cov=app --cov-report=term-missing   # with coverage
```

The tests use a fresh temporary SQLite database for every test, so they never touch your development data.

### Test Report

Latest run (paste your own output from your machine here before submitting):

```
32 passed in ~5s

Name                       Stmts   Miss  Cover
--------------------------------------------------
app/services/bookings.py      44      4    91%
app/services/events.py        70      2    97%
app/routers/events.py         36      0   100%
app/routers/bookings.py       16      0   100%
app/routers/auth.py           26      0   100%
TOTAL                        425     13    97%
```

Test coverage by area:
- **Auth:** registration, duplicate email, password validation, login, token protection, admin seeding
- **Events:** admin-only create/update/delete/add-seats, duplicate codes, upcoming-only listing, search by name/venue/category/price/date
- **Bookings:** seat reduction, total price, overbooking rejection, invalid ticket counts, past events, sold-out events, ownership of "My Bookings", cancel + seat return, double cancel, owner-only cancel, cancel after start

---

## Screenshots

Add your screenshots to `docs/screenshots/` and reference them here:

| Login | Events | Booking | My Bookings | Admin |
|---|---|---|---|---|
| ![login](docs/screenshots/login.png) | ![events](docs/screenshots/events.png) | ![book](docs/screenshots/book.png) | ![bookings](docs/screenshots/bookings.png) | ![admin](docs/screenshots/admin.png) |

---

## My AI Usage

> **Note to the author:** Fill this section in with your own honest account before submitting. Replace every bracketed item with what you actually did.

**Tools used:** [e.g. Claude, GitHub Copilot, ChatGPT — list only the ones you really used]

**How I used them:**
- [e.g. "I asked Claude to suggest a folder structure for a FastAPI service/router split."]
- [e.g. "I wrote the failing tests myself first, then asked the AI to help with the service implementation."]
- [e.g. "I used AI to debug the SQLite datetime comparison issue and reviewed the fix."]

**Reflection:**
[Describe how AI changed your workflow: what it sped up, where it was wrong or needed correction, what you learned by reviewing its output, and what you would do differently.]

All AI-assisted commits include a `Co-authored-by` trailer. Full chat history is stored in the `prompts/` folder.

---

## Design Decisions

- **Service layer:** Business rules live in `services/`, not in routes, so they are easy to test without HTTP.
- **Domain errors:** Services raise `DomainError` subclasses; one exception handler maps them to HTTP codes, keeping routes thin.
- **Atomic seat reservation:** Booking uses a conditional `UPDATE ... WHERE seats_available >= n`, which prevents overselling under concurrent requests.
- **UTC storage:** Datetimes are stored as naive UTC and returned in ISO format; the frontend converts them to the user's local time.
- **Money:** Stored as `float` rounded to 2 decimals for simplicity. For production, use `Decimal` or integer minor units.

---

## Known Limitations & Future Work

- Refresh tokens and password reset are not implemented.
- The "upcoming events" listing hides past events, so admins cannot edit past events from the UI.
- Seats are added via a browser prompt in the admin table; a dedicated form would be nicer.
- Deployment instructions are not included; the backend and frontend can be deployed separately (e.g. Render/Railway for FastAPI, Vercel/Netlify for the Vite build).
