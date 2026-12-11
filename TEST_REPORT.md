# Test Report

Generated from live verification runs against isolated Docker PostgreSQL (`postgres:16-alpine` on port `5433`) and the frontend production toolchain.

## Summary

| Suite / Check | Command | Result | Coverage / Output |
| :--- | :--- | :--- | :--- |
| Backend API & Integration | `cd backend && npx jest --runInBand --verbose --coverage --colors=false` | **4 passed, 4 total** suites (`84 passed, 84 total` tests, `18.2 s`) | `94.84%` Stmts, `81.59%` Branch, `94.52%` Funcs, `94.71%` Lines |
| Frontend Lint | `cd frontend && npm run lint` | **Passed** | `0` errors, `0` warnings |
| Frontend Build | `cd frontend && npm run build` | **Passed** (`786ms`) | `62` modules (`index.html`, `26.97 kB` CSS, `319.44 kB` JS) |

## Backend Test Suite Output (Verbose)

```text
PASS tests/bookings.test.js (8.677 s)
  Bookings & Seat Inventory API (Protected)
    POST /api/events/:id/book
      ✓ returns 401 when unauthenticated (324 ms)
      ✓ returns 400 for invalid event UUID and 404 when event does not exist (288 ms)
      ✓ books tickets, records total_price at booking time, and decrements seats_available (297 ms)
      ✓ rejects missing tickets with 400 without changing seats_available (303 ms)
      ✓ rejects zero tickets with 400 without changing seats_available (293 ms)
      ✓ rejects negative tickets with 400 without changing seats_available (309 ms)
      ✓ rejects fractional tickets with 400 without changing seats_available (296 ms)
      ✓ rejects string tickets with 400 without changing seats_available (282 ms)
      ✓ rejects booking more tickets than seats_available without changing seats (284 ms)
      ✓ allows booking exact remaining seats to 0 and rejects subsequent booking on sold-out event (286 ms)
      ✓ rejects booking a past event without changing seats (289 ms)
      ✓ prevents overselling under concurrent booking requests (298 ms)
    POST /api/events/:id/add-seats
      ✓ returns 401 without JWT and 403 for non-admin user (294 ms)
      ✓ returns 400 for invalid UUID and 404 when event does not exist (281 ms)
      ✓ adds seats as admin and returns the updated event (290 ms)
      ✓ returns 400 for missing seats (300 ms)
      ✓ returns 400 for zero seats (295 ms)
      ✓ returns 400 for negative seats (285 ms)
      ✓ returns 400 for fractional seats (291 ms)
      ✓ returns 400 for string seats (280 ms)
    GET /api/bookings/me
      ✓ returns 401 when unauthenticated (283 ms)
      ✓ returns only the logged-in user bookings with event details ordered newest first (289 ms)
    POST /api/bookings/:id/cancel
      ✓ returns 401 when unauthenticated (282 ms)
      ✓ returns 400 for invalid booking UUID and 404 when booking does not exist (284 ms)
      ✓ forbids another user (including admin) from cancelling someone else booking with 403 (285 ms)
      ✓ cancels booking, marks status cancelled, and restores seats_available (286 ms)
      ✓ rejects cancelling an already cancelled booking without adding seats twice (286 ms)
      ✓ rejects cancelling after the event has already started without restoring seats (289 ms)
      ✓ prevents double-restoring seats under concurrent cancel requests (303 ms)

PASS tests/events.test.js (8.324 s)
  Events API (Protected)
    POST /api/events
      ✓ returns 401 when no token is provided (237 ms)
      ✓ returns 403 when authenticated as a non-admin user (210 ms)
      ✓ creates an event as admin and returns 201 (218 ms)
      ✓ rejects duplicate event_code with 409 (213 ms)
      ✓ returns 400 for missing event_code (221 ms)
      ✓ returns 400 for missing name (209 ms)
      ✓ returns 400 for missing venue (208 ms)
      ✓ returns 400 for missing category (210 ms)
      ✓ returns 400 for invalid event_date (207 ms)
      ✓ returns 400 for negative ticket_price (209 ms)
      ✓ returns 400 for negative seats_available (208 ms)
      ✓ returns 400 for fractional seats_available (206 ms)
    GET /api/events
      ✓ returns 401 without a valid JWT (209 ms)
      ✓ lists only upcoming events ordered by event_date ascending (221 ms)
    GET /api/events/search
      ✓ returns 401 without a valid JWT (224 ms)
      ✓ filters by name case-insensitively and excludes past events (225 ms)
      ✓ filters by venue case-insensitively (218 ms)
      ✓ filters by category case-insensitively (219 ms)
      ✓ filters by date range (start_date and end_date) (217 ms)
      ✓ filters by price range and combines multiple criteria (222 ms)
      ✓ returns 400 for invalid start_date (221 ms)
      ✓ returns 400 for invalid end_date (220 ms)
      ✓ returns 400 for start_date after end_date (220 ms)
      ✓ returns 400 for negative min_price (220 ms)
      ✓ returns 400 for invalid max_price (221 ms)
      ✓ returns 400 for min_price greater than max_price (218 ms)
    PUT /api/events/:id
      ✓ returns 401 without JWT and 403 for non-admin user (217 ms)
      ✓ returns 400 for invalid UUID and 404 when event does not exist (221 ms)
      ✓ updates event details as admin (including keeping its own event_code) (223 ms)
      ✓ rejects updating event_code to one used by another event with 409 (226 ms)
      ✓ returns 400 for empty payload (234 ms)
      ✓ returns 400 for blank name (216 ms)
      ✓ returns 400 for negative ticket_price (224 ms)
      ✓ returns 400 for fractional seats_available (213 ms)
      ✓ returns 400 for invalid event_date (215 ms)
    DELETE /api/events/:id
      ✓ returns 401 without JWT and 403 for non-admin user (218 ms)
      ✓ returns 400 for invalid UUID and 404 when event does not exist (212 ms)
      ✓ deletes the event as admin and removes it from upcoming events (221 ms)

PASS tests/auth.test.js
  Auth API
    POST /api/auth/register
      ✓ registers a new user and returns 201 with user and JWT (88 ms)
      ✓ always assigns role "user" even if admin role is sent in body (71 ms)
      ✓ rejects duplicate email case-insensitively with 409 (137 ms)
      ✓ returns 400 for missing name (10 ms)
      ✓ returns 400 for blank name (2 ms)
      ✓ returns 400 for invalid email (2 ms)
      ✓ returns 400 for short password (1 ms)
      ✓ returns 400 for missing password (3 ms)
    POST /api/auth/login
      ✓ logs in with valid credentials (case-insensitive email) and returns JWT (136 ms)
      ✓ returns 401 for wrong password (138 ms)
      ✓ returns 401 for unknown email (73 ms)
      ✓ returns 400 when email or password is missing (71 ms)
    seedAdmin
      ✓ creates an admin account and promotes an existing user idempotently (274 ms)
      ✓ rejects missing or invalid admin credentials (9 ms)

PASS tests/health.test.js
  GET /api/health
    ✓ returns 200 and { status: "ok" } (3 ms)
    ✓ allows only configured origins in CORS_ORIGIN (2 ms)
    ✓ does not whitelist all origins when CORS_ORIGIN is unset (1 ms)
```

## Coverage Report

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   94.84 |    81.59 |   94.52 |   94.71 |
 src               |   94.11 |    66.66 |     100 |   93.93 |
  app.js           |   94.11 |    66.66 |     100 |   93.93 | 45,51
 src/controllers   |      96 |      100 |     100 |      96 |
  ...controller.js |     100 |      100 |     100 |     100 |
  ...controller.js |   94.44 |      100 |     100 |   94.44 | 33
  ...controller.js |   95.45 |      100 |     100 |   95.45 | 17
 src/db            |   64.28 |    26.66 |   33.33 |   64.28 |
  pool.js          |   88.88 |       50 |     100 |   88.88 | 8
  seedAdmin.js     |   52.63 |    18.18 |   33.33 |   52.63 | 29-41
 src/middleware    |      90 |    83.33 |     100 |      90 |
  ...middleware.js |      90 |    83.33 |     100 |      90 | 15,20
 src/routes        |     100 |      100 |     100 |     100 |
  auth.routes.js   |     100 |      100 |     100 |     100 |
  ...ngs.routes.js |     100 |      100 |     100 |     100 |
  events.routes.js |     100 |      100 |     100 |     100 |
 src/serializers   |     100 |      100 |     100 |     100 |
  ...serializer.js |     100 |      100 |     100 |     100 |
  ...serializer.js |     100 |      100 |     100 |     100 |
  ...serializer.js |     100 |      100 |     100 |     100 |
 src/services      |   97.95 |    94.73 |     100 |   97.82 |
  auth.service.js  |   92.59 |       80 |     100 |   92.59 | 11,41
  ...gs.service.js |     100 |      100 |     100 |     100 |
  ...ts.service.js |   98.48 |    96.29 |     100 |   98.24 | 43
 src/utils         |     100 |        0 |     100 |     100 |
  appError.js      |     100 |        0 |     100 |     100 | 5
 src/validators    |    97.7 |    84.31 |    90.9 |    97.7 |
  ....validator.js |     100 |    80.95 |     100 |     100 | 9,11,29-30
  ....validator.js |     100 |    71.42 |     100 |     100 | 14-23
  ....validator.js |   96.77 |    86.48 |   88.23 |   96.77 | 89-90
-------------------|---------|----------|---------|---------|-------------------
Test Suites: 4 passed, 4 total
Tests:       84 passed, 84 total
Snapshots:   0 total
Time:        18.2 s, estimated 19 s
Ran all test suites.
```
