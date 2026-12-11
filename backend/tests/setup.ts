import path from 'path';
import fs from 'fs';
import { Pool } from 'pg';
import EmbeddedPostgres from 'embedded-postgres';
import { closeDatabase, initializeDatabase, query, setPool } from '../src/config/database';

let embeddedPg: EmbeddedPostgres | null = null;

beforeAll(async () => {
  if (process.env.TEST_DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    await setPool(pool);
    await initializeDatabase();
    return;
  }

  const dbDir = path.resolve(__dirname, '../.embedded-postgres-test');
  if (fs.existsSync(dbDir)) {
    fs.rmSync(dbDir, { recursive: true, force: true });
  }

  embeddedPg = new EmbeddedPostgres({
    databaseDir: dbDir,
    user: 'postgres',
    password: 'password',
    port: 5433,
    persistent: false,
  });

  await embeddedPg.initialise();
  await embeddedPg.start();
  await embeddedPg.createDatabase('ticket_booking_test');

  const pool = new Pool({
    connectionString: 'postgresql://postgres:password@localhost:5433/ticket_booking_test',
  });
  await setPool(pool);
  await initializeDatabase();
});

beforeEach(async () => {
  await query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await closeDatabase();
  if (embeddedPg) {
    await embeddedPg.stop();
    const dbDir = path.resolve(__dirname, '../.embedded-postgres-test');
    if (fs.existsSync(dbDir)) {
      fs.rmSync(dbDir, { recursive: true, force: true });
    }
  }
});
