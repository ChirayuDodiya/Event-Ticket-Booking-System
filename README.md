# Event Ticket Booking System

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD). Registered users can browse upcoming events, search across multiple filters, book tickets, and cancel eligible bookings, while administrators can create, update, delete events, and add seat inventory.

## Tech Stack

- **Backend**: Node.js, Express, `pg`, `bcryptjs`, `jsonwebtoken`
- **Database**: PostgreSQL (NeonDB for deployment/runtime; isolated Docker `postgres:16-alpine` for automated tests)
- **Testing**: Jest, Supertest
- **Frontend**: React, Tailwind CSS, HTML5, CSS3 *(pending implementation)*
- **Workflow**: TDD (Red-Green-Refactor)

## Backend Architecture

```text
backend/
├── jest.config.js
├── src/
│   ├── app.js                  # Express app, middleware & central JSON error handler
│   ├── server.js               # HTTP server entrypoint
│   ├── db/
│   │   ├── pool.js             # pg Pool configuration
│   │   ├── schema.sql          # PostgreSQL DDL (users, events, bookings)
│   │   ├── migrate.js          # Applies schema.sql
│   │   └── seedAdmin.js        # Idempotent admin account seed/promotion script
│   ├── middleware/
│   │   └── auth.middleware.js  # Bearer JWT verification & admin role guard
│   ├── routes/                 # Route definitions (auth, events, bookings)
│   ├── controllers/            # HTTP request/response adapters
│   ├── services/               # Business logic & PostgreSQL transactions
│   ├── validators/             # Input, UUID & query parameter validation
│   ├── serializers/            # Response formatting & sensitive field stripping
│   └── utils/appError.js       # Domain error with HTTP status code
└── tests/
    ├── setupEnv.js             # Forces local Docker DB & blocks NeonDB in test runs
    ├── globalSetup.js          # Applies schema.sql before Jest suites
    ├── health.test.js
    ├── auth.test.js
    ├── events.test.js
    └── bookings.test.js
```

## Database Schema

Defined in [`backend/src/db/schema.sql`](backend/src/db/schema.sql):

- **`users`**: `id` (`UUID`), `name`, `email` (case-insensitive unique index `idx_users_email_lower`), `password_hash`, `role` (`'user'` | `'admin'`), `created_at`.
- **`events`**: `id` (`UUID`), `event_code` (`UNIQUE`), `name`, `venue`, `category`, `event_date` (`TIMESTAMPTZ`), `ticket_price` (`NUMERIC(10,2) >= 0`), `seats_available` (`INTEGER >= 0`), `created_at`, `updated_at`.
- **`bookings`**: `id` (`UUID`), `user_id` (`REFERENCES users(id)`), `event_id` (`REFERENCES events(id)`), `tickets` (`INTEGER >= 1`), `total_price` (`NUMERIC(12,2) >= 0`), `booked_at`, `status` (`'confirmed'` | `'cancelled'`).

## API Endpoints

All protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description & Key Rules |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ status: "ok" }`). |
| `POST` | `/api/auth/register` | Public | Registers a `'user'` account (`name`, `email`, `password` >= 6 chars); ignores client `role`; rejects duplicate email (`409`); returns `{ token, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticates email/password case-insensitively; returns `{ token, user }` (`401` on invalid credentials). |
| `GET` | `/api/events` | Protected | Lists upcoming events (`event_date > NOW()`) sorted soonest first. |
| `GET` | `/api/events/search` | Protected | Searches upcoming events by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`. |
| `POST` | `/api/events` | Admin | Creates an event (`event_code`, `name`, `venue`, `category`, `event_date`, `ticket_price`, `seats_available`). Rejects duplicate `event_code` (`409`). |
| `PUT` | `/api/events/:id` | Admin | Updates one or more event fields; rejects duplicate `event_code` (`409`). |
| `DELETE` | `/api/events/:id` | Admin | Deletes an event (`404` if missing). |
| `POST` | `/api/events/:id/book` | Protected | Books `{ tickets }` (whole number >= 1) inside a `SELECT ... FOR UPDATE` transaction; rejects past events or insufficient seats (`400`); stores price snapshot `total_price`. |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically adds `{ seats }` (whole number >= 1) to `seats_available`. |
| `GET` | `/api/bookings/me` | Protected | Lists logged-in user's bookings with joined event details, newest first. |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancels own upcoming confirmed booking inside a locked transaction, sets `status = 'cancelled'`, and restores `seats_available`. Rejects non-owners (`403`), already-cancelled bookings (`400`), and started events (`400`). |

## Local Setup & Running

### Prerequisites
- **Node.js** v22+ and **npm**
- **PostgreSQL** connection string (NeonDB or local PostgreSQL) for running the backend server
- **Docker & Docker Compose** for running the isolated backend test suite

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL `DATABASE_URL`, `JWT_SECRET`, and desired `PORT` (default `5000`).

Apply the schema and create an admin account:

```bash
npm run db:migrate
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=your-password npm run db:seed-admin
```

Start the API server:

```bash
npm run dev    # watch mode (node --watch)
# or
npm start      # production mode
```

### 2. Running Backend Tests (Isolated Docker PostgreSQL)

Tests are isolated via [`docker-compose.test.yml`](docker-compose.test.yml) (`postgres:16-alpine` on port `5433`) and [`backend/tests/setupEnv.js`](backend/tests/setupEnv.js), which blocks test runs from connecting to NeonDB.

```bash
cd backend
npm run test:db:up
npm test
# or with coverage report:
npm run test:coverage
```

To stop and remove the test container:

```bash
cd backend
npm run test:db:down
```

### 3. Frontend Setup

*Pending — setup and run instructions will be added once the React + Tailwind frontend is implemented.*

## Test Report

Latest full backend run via `cd backend && npm run test:coverage` against Docker PostgreSQL (`ticket_booking_test_db`):

- **Test Suites**: `4 passed, 4 total` (`auth.test.js`, `events.test.js`, `bookings.test.js`, `health.test.js`)
- **Tests**: `82 passed, 82 total` (`0 failed`)
- **Duration**: `19.603 s`

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   94.72 |    81.21 |   94.28 |    94.6 |
 src               |      92 |       50 |     100 |      92 |
 src/controllers   |      96 |      100 |     100 |      96 |
 src/db            |   64.28 |    26.66 |   33.33 |   64.28 |
 src/middleware    |      90 |    83.33 |     100 |      90 |
 src/routes        |     100 |      100 |     100 |     100 |
 src/serializers   |     100 |      100 |     100 |     100 |
 src/services      |   97.95 |    94.73 |     100 |   97.82 |
 src/utils         |     100 |        0 |     100 |     100 |
 src/validators    |    97.7 |    84.31 |    90.9 |    97.7 |
-------------------|---------|----------|---------|---------|-------------------
```

## Screenshots

### Sign Up / Authentication
![Sign Up](ui/Signup.png)

### Upcoming Events & Search
![Upcoming Events](ui/Events.png)

### Ticket Booking Modal
![Book Tickets](ui/Booking.png)

### My Bookings & Cancellation
![My Bookings](ui/My%20Bookings.png)

### Admin Event Management
![Admin Panel](ui/admin.png)

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Primary interactive coding partner used across schema design, Red-Green-Refactor TDD cycles, test isolation setup, and documentation.

### How AI Was Used
- **Requirements & Architecture**: Extracted API contracts, business rules, and deliverable requirements from the assessment brief and organized the backend into `routes/`, `controllers/`, `services/`, `validators/`, `serializers/`, `middleware/`, and `db/`.
- **Database & Test Isolation**: Drafted PostgreSQL DDL constraints (`CHECK`, `UNIQUE`, case-insensitive email index), NeonDB migration/admin seed scripts, and the Docker Compose (`postgres:16-alpine`) test isolation harness (`setupEnv.js` / `globalSetup.js`).
- **TDD Implementation**: Authored failing Supertest integration tests (`RED`) before implementing each feature slice (`GREEN`) — covering auth, protected events CRUD/search, row-locked ticket booking/seat additions, user booking history, and transactional cancellation — then extracted validators/serializers cleanly (`REFACTOR`).
- **Verification**: Ran concurrency and boundary-condition tests (sold-out events, price-snapshot immutability, started-event cancellation, double-cancel prevention) and updated `README.md` with observed coverage output.

### Reflection on AI Impact
Working in strict Red-Green-Refactor slices with an AI assistant accelerated boilerplate, SQL transaction drafting, and edge-case test authoring while keeping every change small and verifiable. Human review remained essential for architectural decisions — such as isolating tests from NeonDB via Docker, separating `validators/` and `serializers/` folders, preventing client role escalation on signup, and keeping commits local until review.
