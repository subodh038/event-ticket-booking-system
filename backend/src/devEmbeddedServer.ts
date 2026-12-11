import path from 'path';
import fs from 'fs';
import os from 'os';
import { Pool } from 'pg';
import app from './app';
import { env } from './config/env';
import { closeDatabase, setPool } from './config/database';
import { seedDatabase } from './db/seed';

/**
 * Starts the Express server backed by a local embedded-postgres instance
 * for environments without a system-wide PostgreSQL service.
 */
async function startWithEmbeddedPostgres(): Promise<void> {
  const dbDir = path.join(os.tmpdir(), 'ticket-booking-embedded-pg-dev');
  if (fs.existsSync(dbDir)) {
    fs.rmSync(dbDir, { recursive: true, force: true });
  }

  const dynamicImport = new Function(
    'specifier',
    'return import(specifier)'
  ) as (specifier: string) => Promise<{ default: new (opts: Record<string, unknown>) => {
    initialise(): Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    createDatabase(name: string): Promise<void>;
  } }>;

  const { default: EmbeddedPostgres } = await dynamicImport('embedded-postgres');
  const embeddedPg = new EmbeddedPostgres({
    databaseDir: dbDir,
    user: 'postgres',
    password: 'password',
    port: 5432,
    persistent: false,
  });

  await embeddedPg.initialise();
  await embeddedPg.start();
  await embeddedPg.createDatabase('ticket_booking');

  const pool = new Pool({
    connectionString: 'postgresql://postgres:password@localhost:5432/ticket_booking',
  });
  await setPool(pool);
  await seedDatabase();

  const server = app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port} (embedded PostgreSQL)`);
  });

  const shutdown = async () => {
    server.close();
    await closeDatabase();
    await embeddedPg.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startWithEmbeddedPostgres().catch((err) => {
  console.error('Failed to start embedded server:', err);
  process.exit(1);
});
