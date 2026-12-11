import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { query } from '../config/database';
import { env } from '../config/env';
import { JwtPayload, SafeUser, User } from '../models/types';
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../utils/errors';

interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

interface LoginInput {
  email?: unknown;
  password?: unknown;
}

export interface AuthResponse {
  token: string;
  user: SafeUser;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

/**
 * Registers a new standard user account and returns a signed JWT.
 */
export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email =
    typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!name) {
    throw new BadRequestError('Name is required');
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new BadRequestError('A valid email address is required');
  }
  if (password.length < 6) {
    throw new BadRequestError('Password must be at least 6 characters long');
  }

  const existing = await query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  if (existing.rows.length > 0) {
    throw new ConflictError('Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const inserted = await query<User>(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'user')
     RETURNING id, name, email, password_hash, role, created_at`,
    [name, email, passwordHash]
  );

  const user = inserted.rows[0];
  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user: toSafeUser(user),
  };
}

/**
 * Authenticates an existing user and returns a signed JWT.
 */
export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const email =
    typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || !password) {
    throw new BadRequestError('Email and password are required');
  }

  const found = await query<User>(
    'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1',
    [email]
  );
  if (found.rows.length === 0) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = found.rows[0];
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user: toSafeUser(user),
  };
}
