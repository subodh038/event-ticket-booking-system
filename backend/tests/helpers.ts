import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../src/config/database';
import { env } from '../src/config/env';
import { UserRole } from '../src/models/types';

export interface TestUserContext {
  id: number;
  email: string;
  role: UserRole;
  token: string;
}

export async function createTestUser(
  role: UserRole = 'user',
  email = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`,
  name = role === 'admin' ? 'Admin User' : 'Standard User'
): Promise<TestUserContext> {
  const passwordHash = await bcrypt.hash('password123', 10);
  const result = await query<{ id: number; email: string; role: UserRole }>(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, role`,
    [name, email, passwordHash, role]
  );
  const user = result.rows[0];
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: '1h' }
  );
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    token,
  };
}

export function futureIsoDate(daysFromNow: number): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

export function pastIsoDate(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}
