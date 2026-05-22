import argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';

export function createAuthService({ db }) {
  async function findUserByEmail(email) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user ?? null;
  }

  async function register({ email, password }) {
    const existing = await findUserByEmail(email);
    if (existing) {
      const error = new Error('Email already in use');
      error.statusCode = 409;
      throw error;
    }

    const hashed = await argon2.hash(password);
    const [result] = await db.insert(users).values({ email, password: hashed });

    return { id: result.insertId, email };
  }

  async function login({ email, password }) {
    const user = await findUserByEmail(email);
    if (!user) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    const valid = await argon2.verify(user.password, password);
    if (!valid) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    return { id: user.id, email: user.email };
  }

  return { register, login };
}
