# Event Ticket Booking System (EventHub)

A full-stack Event Ticket Booking System built with Test-Driven Development (Red-Green-Refactor) for the Incubyte TDD Assessment.

## Technology Stack

- **Frontend**: React.js (Vite + TypeScript), HTML5, CSS3, Tailwind CSS
- **Backend**: Node.js, TypeScript, Express.js
- **Database**: PostgreSQL (`pg`)
- **Authentication**: JWT (`jsonwebtoken`) + `bcryptjs`
- **Testing**: Jest, Supertest, `ts-jest`, `embedded-postgres`

---

## Database Setup Instructions

### Option A: Using an existing PostgreSQL server
1. Create a PostgreSQL database (e.g., `ticket_booking`).
2. Run the schema script in `backend/src/db/schema.sql` (the backend also runs `schema.sql` automatically on startup):
   ```sql
   -- Tables created: users, events, bookings
   ```
3. Configure `backend/.env` based on `backend/.env.example`:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticket_booking
   JWT_SECRET=your_super_secret_jwt_key_change_in_production
   JWT_EXPIRES_IN=24h
   ```
4. (Optional) Seed sample events, a demo user (`user@ticketbooking.com` / `User@123`), and an admin account (`admin@ticketbooking.com` / `Admin@123`):
   ```bash
   cd backend
   npm run seed
   ```

### Option B: Zero-setup local run with `embedded-postgres`
If you do not have a system PostgreSQL service running, the backend includes `npm run dev:embedded`, which starts a local PostgreSQL 16.6 instance on port 5432, initializes the schema, and seeds the sample data automatically.

---

## Backend Setup & Execution

```bash
cd backend
npm install
```

- **Run with external PostgreSQL**:
  ```bash
  npm run dev
  ```
- **Run with embedded PostgreSQL (seeded)**:
  ```bash
  npm run dev:embedded
  ```
- **Typecheck & Build**:
  ```bash
  npm run build
  ```

The backend API runs at `http://localhost:5000`.

---

## Frontend Setup & Execution

```bash
cd frontend
npm install
npm run dev
```

- The React application runs at `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:5000`.
- Production build:
  ```bash
  cd frontend
  npm run build
  ```

---

## API Endpoint Documentation

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`{ name, email, password }`) |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT (`{ email, password }`) |

### Events
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List all upcoming events ordered by date |
| `GET` | `/api/events/search` | Public | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `event_code`) |
| `PUT` | `/api/events/:id` | Admin | Update event details (enforces unique `event_code`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ seats: 50 }`) |

### Bookings
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ tickets: 2 }`) inside a DB transaction |
| `GET` | `/api/bookings/me` | Authenticated | View the logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before the event starts |

---

## Application Screenshots

### Upcoming Events Dashboard & Search
![Events Dashboard](screenshots/events-dashboard.png)

---

## Test Execution Instructions & Results

Run the full backend test suite (runs against a real PostgreSQL 16.6 instance via `embedded-postgres` or `TEST_DATABASE_URL`):

```bash
cd backend
npm test
```

Generate the JSON test report (`backend/test-results.json`):

```bash
cd backend
npm run test:report
```

### Latest Test Results
- **Test Suites**: 3 passed, 3 total (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`)
- **Tests**: 26 passed, 26 total
- **Execution Time**: 6.747 s
- Detailed breakdown available in [TEST_REPORT.md](TEST_REPORT.md).

---

## My AI Usage

### Which AI Tools Were Used
- **Antigravity (Google Deepmind AI Coding Assistant)**: Used as the pair-programming agent throughout the project.

### How They Were Used
- **Architecture & Database Design**: Designed the PostgreSQL schema (`users`, `events`, `bookings`), transactional row-locking strategy (`SELECT ... FOR UPDATE`), and layered Express + TypeScript structure (`routes`, `controllers`, `services`, `middleware`, `models`).
- **Test-Driven Development (Red-Green-Refactor)**: Wrote Supertest/Jest integration tests before implementing each feature module (Authentication, Events, Bookings), verified failing tests (`RED`), implemented the services/controllers/routes (`GREEN`), and committed each phase cleanly to Git.
- **Frontend Implementation**: Built the React + TypeScript + Tailwind CSS SPA (`Navbar`, `AuthForm`, `EventFilters`, `EventCard`, `MyBookings`, `AdminPanel`) matching the assessment specification.
- **Verification & Documentation**: Verified live API and frontend proxy flows, captured application screenshots, and generated the test report and documentation.

### Reflection on How AI Impacted the Development Workflow
AI assistance accelerated boilerplate setup, TypeScript typing, and edge-case test generation (such as concurrent/invalid seat preservation, historical ticket price locking, and duplicate cancellation guards), while keeping the focus on strict TDD cycles and clean separation of concerns. Every generated module and business rule was verified directly through real PostgreSQL test execution and live HTTP checks rather than assumed correct.
