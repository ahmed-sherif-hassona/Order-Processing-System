import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const VALID_CATEGORIES = new Set(['Science', 'Art', 'Religion', 'History', 'Geography']);
const ISBN_REGEX = /^([0-9]{9}[0-9X]|(978|979)[0-9]{10})$/;

function parseDateParam(value: unknown, fieldName: string): Date {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${fieldName} is required`, 400);
  }
  const date = new Date(value.trim());
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${fieldName} must be a valid date`, 400);
  }
  return date;
}

function normalizeIsbn(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[-\s]/g, '').toUpperCase();
}

export async function getSalesReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const startDate = parseDateParam(req.query.startDate, 'startDate');
    const endDate = parseDateParam(req.query.endDate, 'endDate');

    if (startDate > endDate) {
      throw new AppError('startDate must be before or equal to endDate', 400);
    }

    const result = await pool.query(
      `SELECT total_books_sold, total_sales_amount
       FROM report_sales_by_date_range($1, $2)`,
      [startDate.toISOString(), endDate.toISOString()]
    );

    const row = result.rows[0];
    res.status(200).json({
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      totalBooksSold: Number(row.total_books_sold),
      totalSalesAmount: Number(row.total_sales_amount),
    });
  } catch (err) {
    next(err);
  }
}

export async function getTopCustomersReport(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT
         user_id,
         username,
         first_name,
         last_name,
         email,
         order_count,
         total_purchase_amount
       FROM report_top_customers_last_3_months()`
    );

    res.status(200).json({
      customers: result.rows.map((row) => ({
        userId: row.user_id,
        username: row.username,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        orderCount: Number(row.order_count),
        totalPurchaseAmount: Number(row.total_purchase_amount),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getTopBooksByCategoryReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    if (!category || !VALID_CATEGORIES.has(category)) {
      throw new AppError(
        'category is required and must be Science, Art, Religion, History, or Geography',
        400
      );
    }

    const result = await pool.query(
      `SELECT isbn, title, category, total_copies_sold, total_sales_amount
       FROM report_top_books_by_category($1)`,
      [category]
    );

    res.status(200).json({
      category,
      books: result.rows.map((row) => ({
        isbn: row.isbn,
        title: row.title,
        category: row.category,
        totalCopiesSold: Number(row.total_copies_sold),
        totalSalesAmount: Number(row.total_sales_amount),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublisherOrderCountReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isbn = normalizeIsbn(req.params.isbn);
    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    const result = await pool.query(
      `SELECT isbn, order_count FROM report_publisher_order_count($1)`,
      [isbn]
    );

    const row = result.rows[0];
    res.status(200).json({
      isbn: row.isbn,
      orderCount: Number(row.order_count),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPendingPublisherOrdersReport(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT publisher_order_id, isbn, quantity, order_date
       FROM report_pending_publisher_orders()`
    );

    res.status(200).json({
      pendingOrders: result.rows.map((row) => ({
        orderId: row.publisher_order_id,
        isbn: row.isbn,
        quantity: row.quantity,
        orderDate: row.order_date,
      })),
    });
  } catch (err) {
    next(err);
  }
}
