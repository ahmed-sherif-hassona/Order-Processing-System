import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const VALID_STATUSES = new Set(['Pending', 'Confirmed']);

function mapPublisherOrderRow(row: {
  publisher_order_id: number;
  isbn: string;
  book_title: string;
  publisher_id: number;
  publisher_name: string;
  quantity: number;
  order_date: Date;
  status: string;
  confirmed_at: Date | null;
}) {
  return {
    orderId: row.publisher_order_id,
    isbn: row.isbn,
    bookTitle: row.book_title,
    publisherId: row.publisher_id,
    publisherName: row.publisher_name,
    quantity: row.quantity,
    orderDate: row.order_date,
    status: row.status,
    confirmedAt: row.confirmed_at,
  };
}

export async function listPublisherOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawStatus =
      typeof req.query.status === 'string' && req.query.status.trim()
        ? req.query.status.trim()
        : null;

    if (rawStatus && !VALID_STATUSES.has(rawStatus)) {
      throw new AppError('Status filter must be Pending or Confirmed', 400);
    }

    const result = await pool.query(
      `SELECT
         po.publisher_order_id,
         po.isbn,
         b.title AS book_title,
         po.publisher_id,
         p.name AS publisher_name,
         po.quantity,
         po.order_date,
         po.status,
         po.confirmed_at
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = po.publisher_id
       WHERE ($1::varchar IS NULL OR po.status = $1)
       ORDER BY po.order_date DESC, po.publisher_order_id DESC`,
      [rawStatus]
    );

    res.status(200).json({
      publisherOrders: result.rows.map(mapPublisherOrderRow),
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmPublisherOrder(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orderId = Number(req.params.orderId);
    if (!Number.isInteger(orderId) || orderId < 1) {
      throw new AppError('Invalid orderId', 400);
    }

    // trg_publisher_orders_confirm handles confirmed_at, stock +10, and duplicate-confirm guard
    const updated = await pool.query(
      `UPDATE publisher_orders
       SET status = 'Confirmed'
       WHERE publisher_order_id = $1
       RETURNING publisher_order_id`,
      [orderId]
    );

    if (updated.rowCount === 0) {
      throw new AppError('Publisher order not found', 404);
    }

    const details = await pool.query(
      `SELECT
         po.publisher_order_id,
         po.isbn,
         b.title AS book_title,
         po.publisher_id,
         p.name AS publisher_name,
         po.quantity,
         po.order_date,
         po.status,
         po.confirmed_at
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = po.publisher_id
       WHERE po.publisher_order_id = $1`,
      [orderId]
    );

    res.status(200).json({
      publisherOrder: mapPublisherOrderRow(details.rows[0]),
    });
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    if (pgErr.code === 'P0001' && pgErr.message) {
      if (pgErr.message.includes('already confirmed')) {
        next(new AppError(pgErr.message, 409));
        return;
      }
      next(new AppError(pgErr.message, 400));
      return;
    }
    next(err);
  }
}
