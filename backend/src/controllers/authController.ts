import bcrypt from 'bcrypt';
import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { UserRole } from '../types/session';

const BCRYPT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface UserRow {
  user_id: number;
  username: string;
  password_hash: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  shipping_address: string | null;
  created_at: Date;
}

function toSafeUser(row: Omit<UserRow, 'password_hash'>) {
  return {
    userId: row.user_id,
    username: row.username,
    role: row.role,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    shippingAddress: row.shipping_address,
    createdAt: row.created_at,
  };
}

function readTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const username = readTrimmedString(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const firstName = readTrimmedString(req.body?.firstName ?? req.body?.first_name);
    const lastName = readTrimmedString(req.body?.lastName ?? req.body?.last_name);
    const email = readTrimmedString(req.body?.email).toLowerCase();
    const phone = readTrimmedString(req.body?.phone);
    const shippingAddress = readTrimmedString(
      req.body?.shippingAddress ?? req.body?.shipping_address
    );

    if (!username || !password || !firstName || !lastName || !email || !phone || !shippingAddress) {
      throw new AppError('All registration fields are required', 400);
    }
    if (username.length > 50) {
      throw new AppError('Username must be at most 50 characters', 400);
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }
    if (!EMAIL_REGEX.test(email) || email.length > 255) {
      throw new AppError('Valid email address is required', 400);
    }
    if (phone.length > 30) {
      throw new AppError('Phone number must be at most 30 characters', 400);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Public signup always creates Customer accounts only
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `INSERT INTO users (
         username, password_hash, role, first_name, last_name, email, phone, shipping_address
       )
       VALUES ($1, $2, 'Customer', $3, $4, $5, $6, $7)
       RETURNING user_id, username, role, first_name, last_name, email, phone, shipping_address, created_at`,
      [username, passwordHash, firstName, lastName, email, phone, shippingAddress]
    );

    res.status(201).json({ user: toSafeUser(result.rows[0]) });
  } catch (err) {
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505') {
      if (pgErr.constraint === 'uq_users_username') {
        next(new AppError('Username already exists', 409));
        return;
      }
      if (pgErr.constraint === 'uq_users_email') {
        next(new AppError('Email already exists', 409));
        return;
      }
      next(new AppError('Account with that username or email already exists', 409));
      return;
    }
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const username = readTrimmedString(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      throw new AppError('Username and password are required', 400);
    }

    const result = await pool.query<UserRow>(
      `SELECT user_id, username, password_hash, role, first_name, last_name,
              email, phone, shipping_address, created_at
       FROM users
       WHERE username = $1`,
      [username]
    );

    const user = result.rows[0];
    if (!user) {
      throw new AppError('Invalid username or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid username or password', 401);
    }

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        next(regenErr);
        return;
      }

      req.session.user = {
        userId: user.user_id,
        username: user.username,
        role: user.role,
      };

      req.session.save((saveErr) => {
        if (saveErr) {
          next(saveErr);
          return;
        }
        res.status(200).json({ user: toSafeUser(user) });
      });
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionUser = req.session?.user;

    // Clear active shopping cart items on explicit Customer logout (FR-CART-04, DEC-10)
    if (sessionUser?.role === 'Customer') {
      await pool.query(
        `DELETE FROM cart_items
         WHERE cart_id IN (SELECT cart_id FROM carts WHERE user_id = $1)`,
        [sessionUser.userId]
      );
      await pool.query(
        `UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE user_id = $1`,
        [sessionUser.userId]
      );
    }

    req.session.destroy((destroyErr) => {
      if (destroyErr) {
        next(destroyErr);
        return;
      }
      res.clearCookie(env.sessionCookieName, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.nodeEnv === 'production',
      });
      res.status(200).json({ message: 'Logged out successfully' });
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionUser = req.session?.user;
    if (!sessionUser) {
      throw new AppError('Authentication required', 401);
    }

    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `SELECT user_id, username, role, first_name, last_name,
              email, phone, shipping_address, created_at
       FROM users
       WHERE user_id = $1`,
      [sessionUser.userId]
    );

    const user = result.rows[0];
    if (!user) {
      throw new AppError('Authentication required', 401);
    }

    res.status(200).json({ user: toSafeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;

    const hasUsername = req.body?.username !== undefined;
    const hasFirstName = req.body?.firstName !== undefined || req.body?.first_name !== undefined;
    const hasLastName = req.body?.lastName !== undefined || req.body?.last_name !== undefined;
    const hasEmail = req.body?.email !== undefined;
    const hasPhone = req.body?.phone !== undefined;
    const hasAddress =
      req.body?.shippingAddress !== undefined || req.body?.shipping_address !== undefined;

    if (!hasUsername && !hasFirstName && !hasLastName && !hasEmail && !hasPhone && !hasAddress) {
      throw new AppError('At least one profile field must be provided', 400);
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (hasUsername) {
      const username = readTrimmedString(req.body.username);
      if (!username || username.length > 50) {
        throw new AppError('Username must be non-empty and at most 50 characters', 400);
      }
      values.push(username);
      updates.push(`username = $${values.length}`);
    }

    if (hasFirstName) {
      const firstName = readTrimmedString(req.body.firstName ?? req.body.first_name);
      if (!firstName || firstName.length > 100) {
        throw new AppError('First name must be non-empty and at most 100 characters', 400);
      }
      values.push(firstName);
      updates.push(`first_name = $${values.length}`);
    }

    if (hasLastName) {
      const lastName = readTrimmedString(req.body.lastName ?? req.body.last_name);
      if (!lastName || lastName.length > 100) {
        throw new AppError('Last name must be non-empty and at most 100 characters', 400);
      }
      values.push(lastName);
      updates.push(`last_name = $${values.length}`);
    }

    if (hasEmail) {
      const email = readTrimmedString(req.body.email).toLowerCase();
      if (!EMAIL_REGEX.test(email) || email.length > 255) {
        throw new AppError('Valid email address is required', 400);
      }
      values.push(email);
      updates.push(`email = $${values.length}`);
    }

    if (hasPhone) {
      const phone = readTrimmedString(req.body.phone);
      if (!phone || phone.length > 30) {
        throw new AppError('Phone number must be non-empty and at most 30 characters', 400);
      }
      values.push(phone);
      updates.push(`phone = $${values.length}`);
    }

    if (hasAddress) {
      const shippingAddress = readTrimmedString(
        req.body.shippingAddress ?? req.body.shipping_address
      );
      if (!shippingAddress) {
        throw new AppError('Shipping address must be non-empty', 400);
      }
      values.push(shippingAddress);
      updates.push(`shipping_address = $${values.length}`);
    }

    values.push(userId);
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `UPDATE users
       SET ${updates.join(', ')}
       WHERE user_id = $${values.length}
       RETURNING user_id, username, role, first_name, last_name, email, phone, shipping_address, created_at`,
      values
    );

    const updated = result.rows[0];
    if (!updated) {
      throw new AppError('User not found', 404);
    }

    req.session.user!.username = updated.username;

    res.status(200).json({ user: toSafeUser(updated) });
  } catch (err) {
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505') {
      if (pgErr.constraint === 'uq_users_username') {
        next(new AppError('Username already exists', 409));
        return;
      }
      if (pgErr.constraint === 'uq_users_email') {
        next(new AppError('Email already exists', 409));
        return;
      }
      next(new AppError('Username or email already exists', 409));
      return;
    }
    next(err);
  }
}

export async function updatePassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;
    const currentPassword =
      typeof (req.body?.currentPassword ?? req.body?.current_password) === 'string'
        ? (req.body?.currentPassword ?? req.body?.current_password)
        : '';
    const newPassword =
      typeof (req.body?.newPassword ?? req.body?.new_password) === 'string'
        ? (req.body?.newPassword ?? req.body?.new_password)
        : '';

    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required', 400);
    }
    if (newPassword.length < 6) {
      throw new AppError('New password must be at least 6 characters', 400);
    }

    const result = await pool.query<{ password_hash: string }>(
      `SELECT password_hash FROM users WHERE user_id = $1`,
      [userId]
    );
    const user = result.rows[0];
    if (!user) {
      throw new AppError('Authentication required', 401);
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 401);
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await pool.query(`UPDATE users SET password_hash = $1 WHERE user_id = $2`, [newHash, userId]);

    res.status(200).json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}
