import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Role } from '../models/User';

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  name: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(user: SessionUser): string {
  const secret = process.env.JWT_SECRET as string;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(user, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any });
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const secret = process.env.JWT_SECRET as string;
    return jwt.verify(token, secret) as SessionUser;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = 'hc_session';
