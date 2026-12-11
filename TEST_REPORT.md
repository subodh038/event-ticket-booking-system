# Test Report — Event Ticket Booking System

## Summary

- **Test Runner**: Jest (`ts-jest`) + Supertest
- **Database**: Real PostgreSQL 16.6 (`embedded-postgres` on port 5433 for isolated test runs, or `TEST_DATABASE_URL`)
- **Command**: `cd backend && npm run test:report`
- **Total Suites**: 3 passed, 3 total
- **Total Tests**: 26 passed, 26 total
- **Execution Time**: 6.747 s
- **Raw JSON Report**: `backend/test-results.json`

## Test Suites & Cases

### 1. `backend/tests/auth.test.ts` (8/8 passed)
- **Database initialization**
  - `connects to PostgreSQL and initializes required tables` — PASSED
- **POST /api/auth/register**
  - `registers a new user and returns a JWT token` — PASSED
  - `rejects duplicate email registration with 409` — PASSED
  - `rejects invalid registration input with 400` — PASSED
- **POST /api/auth/login**
  - `logs in an existing user with valid credentials` — PASSED
  - `rejects wrong password with 401` — PASSED
  - `rejects unknown email with 401` — PASSED
  - `rejects missing credentials with 400` — PASSED

### 2. `backend/tests/events.test.ts` (9/9 passed)
- **POST /api/events**
  - `allows admin to create an event` — PASSED
  - `rejects non-admin users with 403` — PASSED
  - `rejects unauthenticated requests with 401` — PASSED
  - `rejects duplicate event codes with 409` — PASSED
- **GET /api/events**
  - `lists only upcoming events ordered by event_date ascending` — PASSED
- **GET /api/events/search**
  - `filters by name, venue, category, date range, and price range` — PASSED
- **PUT /api/events/:id**
  - `updates event details and rejects duplicate event_code` — PASSED
- **DELETE /api/events/:id**
  - `allows admin to delete an event and returns 404 when missing` — PASSED
- **POST /api/events/:id/add-seats**
  - `adds seats to an event (admin only) and validates whole number >= 1` — PASSED

### 3. `backend/tests/bookings.test.ts` (9/9 passed)
- **POST /api/events/:id/book**
  - `books tickets, stores total_price at booking time, and decrements available_seats` — PASSED
  - `validates ticket quantity as a whole number >= 1 without changing seats` — PASSED
  - `rejects booking when requested tickets exceed available seats without changing seats` — PASSED
  - `rejects booking past events without changing seats` — PASSED
- **GET /api/bookings/me**
  - `returns only bookings belonging to the authenticated user` — PASSED
- **POST /api/bookings/:id/cancel**
  - `cancels a booking owned by the user and returns tickets to available_seats` — PASSED
  - `rejects cancellation by another user with 403` — PASSED
  - `rejects duplicate cancellation and does not add seats twice` — PASSED
  - `rejects cancellation after the event has started` — PASSED
