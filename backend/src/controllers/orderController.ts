import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';
import { validateMockCard } from '../utils/cardValidation';

interface OrderItemSummary {
  isbn: string;
  title: string;
  coverImageUrl: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface OrderSummary {
  orderId: number;
  orderDate: Date;
  totalPrice: number;
  paymentStatus: string;
  items: OrderItemSummary[];
}

export async function checkout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;
    const cardNumber = req.body?.cardNumber ?? req.body?.card_number;
    const expiryDate = req.body?.expiryDate ?? req.body?.expiry_date;

    validateMockCard(cardNumber, expiryDate);

    const checkoutRes = await pool.query(
      `SELECT order_id, order_date, total_price, payment_status
       FROM checkout_cart($1)`,
      [userId]
    );

    const orderRow = checkoutRes.rows[0];
    const itemsRes = await pool.query(
      `SELECT
         oi.isbn,
         b.title,
         b.cover_image_url,
         oi.quantity,
         oi.unit_price,
         (oi.quantity * oi.unit_price)::NUMERIC(12, 2) AS line_total
       FROM order_items oi
       JOIN books b ON b.isbn = oi.isbn
       WHERE oi.order_id = $1
       ORDER BY oi.isbn ASC`,
      [orderRow.order_id]
    );

    const order: OrderSummary = {
      orderId: orderRow.order_id,
      orderDate: orderRow.order_date,
      totalPrice: Number(orderRow.total_price),
      paymentStatus: orderRow.payment_status,
      items: itemsRes.rows.map((row) => ({
        isbn: row.isbn,
        title: row.title,
        coverImageUrl: row.cover_image_url ?? null,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        lineTotal: Number(row.line_total),
      })),
    };

    res.status(201).json({ order });
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    if (pgErr.code === 'P0001' && pgErr.message) {
      if (pgErr.message.startsWith('Insufficient stock')) {
        next(new AppError(pgErr.message, 409));
        return;
      }
      if (pgErr.message === 'Shopping cart is empty') {
        next(new AppError(pgErr.message, 400));
        return;
      }
      next(new AppError(pgErr.message, 400));
      return;
    }
    next(err);
  }
}

export async function listOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;

    const result = await pool.query(
      `SELECT
         h.order_id,
         h.order_date,
         h.total_price,
         h.payment_status,
         h.isbn,
         h.title,
         b.cover_image_url,
         h.quantity,
         h.unit_price,
         h.line_total
       FROM get_customer_order_history($1) h
       JOIN books b ON b.isbn = h.isbn`,
      [userId]
    );

    const ordersMap = new Map<number, OrderSummary>();
    for (const row of result.rows) {
      let order = ordersMap.get(row.order_id);
      if (!order) {
        order = {
          orderId: row.order_id,
          orderDate: row.order_date,
          totalPrice: Number(row.total_price),
          paymentStatus: row.payment_status,
          items: [],
        };
        ordersMap.set(row.order_id, order);
      }

      order.items.push({
        isbn: row.isbn,
        title: row.title,
        coverImageUrl: row.cover_image_url ?? null,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        lineTotal: Number(row.line_total),
      });
    }

    res.status(200).json({ orders: Array.from(ordersMap.values()) });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session.user!.userId;
    const orderId = Number(req.params.orderId);
    if (!Number.isInteger(orderId) || orderId < 1) {
      throw new AppError('Invalid orderId', 400);
    }

    const orderRes = await pool.query(
      `SELECT order_id, order_date, total_price, payment_status
       FROM customer_orders
       WHERE order_id = $1 AND user_id = $2`,
      [orderId, userId]
    );

    const orderRow = orderRes.rows[0];
    if (!orderRow) {
      throw new AppError('Order not found', 404);
    }

    const itemsRes = await pool.query(
      `SELECT
         oi.isbn,
         b.title,
         b.cover_image_url,
         oi.quantity,
         oi.unit_price,
         (oi.quantity * oi.unit_price)::NUMERIC(12, 2) AS line_total
       FROM order_items oi
       JOIN books b ON b.isbn = oi.isbn
       WHERE oi.order_id = $1
       ORDER BY oi.isbn ASC`,
      [orderId]
    );

    const order: OrderSummary = {
      orderId: orderRow.order_id,
      orderDate: orderRow.order_date,
      totalPrice: Number(orderRow.total_price),
      paymentStatus: orderRow.payment_status,
      items: itemsRes.rows.map((row) => ({
        isbn: row.isbn,
        title: row.title,
        coverImageUrl: row.cover_image_url ?? null,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        lineTotal: Number(row.line_total),
      })),
    };

    res.status(200).json({ order });
  } catch (err) {
    next(err);
  }
}
