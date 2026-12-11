import { Pool } from 'pg';
import { closeDatabase, initializeDatabase, query, setPool } from '../src/config/database';

beforeAll(async () => {
  const connectionString =
    process.env.TEST_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'postgresql://postgres:password@localhost:5433/ticket_booking_test';

  const pool = new Pool({ connectionString });
  await setPool(pool);
  await initializeDatabase();
});

beforeEach(async () => {
  await query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await closeDatabase();
});
