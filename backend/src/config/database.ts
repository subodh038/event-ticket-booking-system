import fs from 'fs';
import path from 'path';
import { Pool, PoolClient, PoolConfig, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

let pool: Pool | null = null;

function buildPoolConfig(): PoolConfig {
  const connectionString = process.env.DATABASE_URL || env.databaseUrl;
  const requiresSsl =
    env.isProduction ||
    connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech');

  return {
    connectionString,
    ...(requiresSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

/**
 * Returns a singleton PostgreSQL connection pool.
 */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool(buildPoolConfig());
  }
  return pool;
}

/**
 * Replaces the active pool (used by test harness after starting test DB).
 */
export async function setPool(newPool: Pool): Promise<void> {
  if (pool && pool !== newPool) {
    await pool.end();
  }
  pool = newPool;
}

/**
 * Executes a parameterized SQL query against the pool.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

/**
 * Runs a callback inside a PostgreSQL transaction, rolling back on any error.
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Initializes database tables from schema.sql.
 */
export async function initializeDatabase(): Promise<void> {
  const compiledPath = path.resolve(__dirname, '../db/schema.sql');
  const sourcePath = path.resolve(__dirname, '../../src/db/schema.sql');
  const schemaPath = fs.existsSync(compiledPath) ? compiledPath : sourcePath;
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await getPool().query(schemaSql);
}

/**
 * Closes the active database pool.
 */
export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
