import { NextFunction, Request, Response } from 'express';
import { PoolClient } from 'pg';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const ISBN_REGEX = /^([0-9]{9}[0-9X]|(978|979)[0-9]{10})$/;

function normalizeIsbn(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[-\s]/g, '').toUpperCase();
}

function parseQuantity(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new AppError('quantity must be a positive integer', 400);
  }
  return num;
}

async function fetchCartResponse(client: PoolClient | typeof pool, userId: number) {
  const result = await client.query(
    `SELECT c.isbn, c.title, c.quantity, c.unit_price, c.line_total, c.cart_total, b.cover_image_url
     FROM get_cart_items($1) c
     JOIN books b ON b.isbn = c.isbn`,
    [userId]
  );

  const items = result.rows.map((row) => ({
    isbn: row.isbn,
    title: row.title,
    coverImageUrl: row.cover_image_url ?? null,
    unitPrice: Number(row.unit_price),
    quantity: row.quantity,
    lineTotal: Number(row.line_total),
  }));

  const cartTotal = result.rows.length > 0 ? Number(result.rows[0].cart_total) : 0;

  return { items, cartTotal };
}

export async function getCart(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;
    const cart = await fetchCartResponse(pool, userId);
    res.status(200).json(cart);
  } catch (err) {
    next(err);
  }
}

export async function addCartItem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const userId = req.session.user!.userId;
    const isbn = normalizeIsbn(req.body?.isbn);
    const quantity = parseQuantity(req.body?.quantity);

    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    await client.query('BEGIN');

    const bookRes = await client.query('SELECT isbn FROM books WHERE isbn = $1', [isbn]);
    if (bookRes.rowCount === 0) {
      throw new AppError('Book not found', 404);
    }

    const cartRes = await client.query(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id)
       DO UPDATE SET updated_at = CURRENT_TIMESTAMP
       RETURNING cart_id`,
      [userId]
    );
    const cartId: number = cartRes.rows[0].cart_id;

    await client.query(
      `INSERT INTO cart_items (cart_id, isbn, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, isbn)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [cartId, isbn, quantity]
    );

    const cart = await fetchCartResponse(client, userId);
    await client.query('COMMIT');

    res.status(201).json(cart);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(err);
  } finally {
    client.release();
  }
}

export async function updateCartItem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const userId = req.session.user!.userId;
    const isbn = normalizeIsbn(req.params.isbn);
    const quantity = parseQuantity(req.body?.quantity);

    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    await client.query('BEGIN');

    const updated = await client.query(
      `UPDATE cart_items ci
       SET quantity = $1
       FROM carts c
       WHERE ci.cart_id = c.cart_id
         AND c.user_id = $2
         AND ci.isbn = $3
       RETURNING ci.cart_id`,
      [quantity, userId, isbn]
    );

    if (updated.rowCount === 0) {
      throw new AppError('Cart item not found', 404);
    }

    await client.query(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = $1',
      [updated.rows[0].cart_id]
    );

    const cart = await fetchCartResponse(client, userId);
    await client.query('COMMIT');

    res.status(200).json(cart);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(err);
  } finally {
    client.release();
  }
}

export async function removeCartItem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const userId = req.session.user!.userId;
    const isbn = normalizeIsbn(req.params.isbn);

    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    await client.query('BEGIN');

    const deleted = await client.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.cart_id = c.cart_id
         AND c.user_id = $1
         AND ci.isbn = $2
       RETURNING ci.cart_id`,
      [userId, isbn]
    );

    if (deleted.rowCount === 0) {
      throw new AppError('Cart item not found', 404);
    }

    await client.query(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = $1',
      [deleted.rows[0].cart_id]
    );

    const cart = await fetchCartResponse(client, userId);
    await client.query('COMMIT');

    res.status(200).json(cart);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(err);
  } finally {
    client.release();
  }
}

export async function clearCart(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const userId = req.session.user!.userId;

    await client.query('BEGIN');

    await client.query(
      `DELETE FROM cart_items
       WHERE cart_id IN (SELECT cart_id FROM carts WHERE user_id = $1)`,
      [userId]
    );
    await client.query(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [userId]
    );

    await client.query('COMMIT');

    res.status(200).json({ items: [], cartTotal: 0 });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(err);
  } finally {
    client.release();
  }
}
