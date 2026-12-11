const path = require('path');
const fs = require('fs');
const os = require('os');

const dbDir = path.join(os.tmpdir(), 'ticket-booking-embedded-pg-test');

module.exports = async function globalSetup() {
  if (process.env.TEST_DATABASE_URL) {
    return;
  }

  if (fs.existsSync(dbDir)) {
    fs.rmSync(dbDir, { recursive: true, force: true });
  }

  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const embeddedPg = new EmbeddedPostgres({
    databaseDir: dbDir,
    user: 'postgres',
    password: 'password',
    port: 5433,
    persistent: false,
  });

  await embeddedPg.initialise();
  await embeddedPg.start();
  await embeddedPg.createDatabase('ticket_booking_test');

  process.env.TEST_DATABASE_URL =
    'postgresql://postgres:password@localhost:5433/ticket_booking_test';
  globalThis.__EMBEDDED_PG__ = embeddedPg;
  globalThis.__EMBEDDED_PG_DIR__ = dbDir;
};
