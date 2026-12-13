import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const ISBN_REGEX = /^([0-9]{9}[0-9X]|(978|979)[0-9]{10})$/;

function normalizeIsbn(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[-\s]/g, '').toUpperCase();
}

function parseOfferInput(body: Record<string, unknown>) {
  const isbn = normalizeIsbn(body?.isbn);
  if (!ISBN_REGEX.test(isbn)) {
    throw new AppError('Invalid ISBN format', 400);
  }

  const discountPercent = Number(body?.discountPercent);
  if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent >= 100) {
    throw new AppError('discountPercent must be greater than 0 and less than 100', 400);
  }

  const startsAtRaw = body?.startsAt;
  const startsAt =
    typeof startsAtRaw === 'string' && startsAtRaw.trim()
      ? new Date(startsAtRaw.trim())
      : new Date();
  if (Number.isNaN(startsAt.getTime())) {
    throw new AppError('startsAt must be a valid date/time', 400);
  }

  const endsAtRaw = body?.endsAt;
  let endsAt: Date | null = null;
  if (typeof endsAtRaw === 'string' && endsAtRaw.trim()) {
    endsAt = new Date(endsAtRaw.trim());
    if (Number.isNaN(endsAt.getTime())) {
      throw new AppError('endsAt must be a valid date/time', 400);
    }
  }

  if (endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new AppError('endsAt must be after startsAt', 400);
  }

  const isLimitedTime = Boolean(body?.isLimitedTime);
  if (isLimitedTime && !endsAt) {
    throw new AppError('Limited-time offers require an end date/time', 400);
  }

  let label: string | null = null;
  if (typeof body?.label === 'string' && body.label.trim()) {
    label = body.label.trim().slice(0, 100);
  }

  return { isbn, discountPercent, startsAt, endsAt, isLimitedTime, label };
}

function mapOfferRow(row: Record<string, unknown>) {
  return {
    offerId: Number(row.offer_id),
    isbn: String(row.isbn),
    title: String(row.title),
    coverImageUrl: (row.cover_image_url as string | null) ?? null,
    originalPrice: Number(row.selling_price),
    discountPercent: Number(row.discount_percent),
    discountedPrice: Number(row.discounted_price),
    startsAt: row.starts_at,
    endsAt: row.ends_at ?? null,
    isLimitedTime: Boolean(row.is_limited_time),
    label: (row.label as string | null) ?? null,
    status: String(row.status),
    createdAt: row.created_at,
  };
}

export async function listOffers(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await pool.query(`
      SELECT
        o.offer_id,
        o.isbn,
        b.title,
        b.cover_image_url,
        b.selling_price,
        o.discount_percent,
        ROUND(b.selling_price * (1 - o.discount_percent / 100.0), 2) AS discounted_price,
        o.starts_at,
        o.ends_at,
        o.is_limited_time,
        o.label,
        o.created_at,
        CASE
          WHEN o.starts_at > CURRENT_TIMESTAMP THEN 'Upcoming'
          WHEN o.ends_at IS NOT NULL AND o.ends_at <= CURRENT_TIMESTAMP THEN 'Expired'
          ELSE 'Active'
        END AS status
      FROM book_offers o
      JOIN books b ON b.isbn = o.isbn
      ORDER BY
        CASE
          WHEN o.starts_at <= CURRENT_TIMESTAMP AND (o.ends_at IS NULL OR o.ends_at > CURRENT_TIMESTAMP) THEN 1
          WHEN o.starts_at > CURRENT_TIMESTAMP THEN 2
          ELSE 3
        END,
        o.ends_at ASC NULLS LAST,
        o.offer_id DESC
    `);

    res.status(200).json({ offers: result.rows.map(mapOfferRow) });
  } catch (err) {
    next(err);
  }
}

export async function createOffer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = parseOfferInput((req.body ?? {}) as Record<string, unknown>);

    const bookRes = await pool.query('SELECT isbn FROM books WHERE isbn = $1', [input.isbn]);
    if (bookRes.rowCount === 0) {
      throw new AppError('Book not found', 404);
    }

    const insertRes = await pool.query(
      `INSERT INTO book_offers (isbn, discount_percent, starts_at, ends_at, is_limited_time, label)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING offer_id`,
      [
        input.isbn,
        input.discountPercent,
        input.startsAt.toISOString(),
        input.endsAt ? input.endsAt.toISOString() : null,
        input.isLimitedTime,
        input.label,
      ]
    );

    const offerId = insertRes.rows[0].offer_id;
    const detailRes = await pool.query(
      `SELECT
         o.offer_id,
         o.isbn,
         b.title,
         b.cover_image_url,
         b.selling_price,
         o.discount_percent,
         ROUND(b.selling_price * (1 - o.discount_percent / 100.0), 2) AS discounted_price,
         o.starts_at,
         o.ends_at,
         o.is_limited_time,
         o.label,
         o.created_at,
         CASE
           WHEN o.starts_at > CURRENT_TIMESTAMP THEN 'Upcoming'
           WHEN o.ends_at IS NOT NULL AND o.ends_at <= CURRENT_TIMESTAMP THEN 'Expired'
           ELSE 'Active'
         END AS status
       FROM book_offers o
       JOIN books b ON b.isbn = o.isbn
       WHERE o.offer_id = $1`,
      [offerId]
    );

    res.status(201).json({ offer: mapOfferRow(detailRes.rows[0]) });
  } catch (err) {
    next(err);
  }
}

export async function updateOffer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const offerId = Number(req.params.offerId);
    if (!Number.isInteger(offerId) || offerId < 1) {
      throw new AppError('Invalid offerId', 400);
    }

    const existing = await pool.query('SELECT offer_id FROM book_offers WHERE offer_id = $1', [
      offerId,
    ]);
    if (existing.rowCount === 0) {
      throw new AppError('Offer not found', 404);
    }

    const input = parseOfferInput((req.body ?? {}) as Record<string, unknown>);

    const bookRes = await pool.query('SELECT isbn FROM books WHERE isbn = $1', [input.isbn]);
    if (bookRes.rowCount === 0) {
      throw new AppError('Book not found', 404);
    }

    await pool.query(
      `UPDATE book_offers
       SET isbn = $1,
           discount_percent = $2,
           starts_at = $3,
           ends_at = $4,
           is_limited_time = $5,
           label = $6
       WHERE offer_id = $7`,
      [
        input.isbn,
        input.discountPercent,
        input.startsAt.toISOString(),
        input.endsAt ? input.endsAt.toISOString() : null,
        input.isLimitedTime,
        input.label,
        offerId,
      ]
    );

    const detailRes = await pool.query(
      `SELECT
         o.offer_id,
         o.isbn,
         b.title,
         b.cover_image_url,
         b.selling_price,
         o.discount_percent,
         ROUND(b.selling_price * (1 - o.discount_percent / 100.0), 2) AS discounted_price,
         o.starts_at,
         o.ends_at,
         o.is_limited_time,
         o.label,
         o.created_at,
         CASE
           WHEN o.starts_at > CURRENT_TIMESTAMP THEN 'Upcoming'
           WHEN o.ends_at IS NOT NULL AND o.ends_at <= CURRENT_TIMESTAMP THEN 'Expired'
           ELSE 'Active'
         END AS status
       FROM book_offers o
       JOIN books b ON b.isbn = o.isbn
       WHERE o.offer_id = $1`,
      [offerId]
    );

    res.status(200).json({ offer: mapOfferRow(detailRes.rows[0]) });
  } catch (err) {
    next(err);
  }
}

export async function deleteOffer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const offerId = Number(req.params.offerId);
    if (!Number.isInteger(offerId) || offerId < 1) {
      throw new AppError('Invalid offerId', 400);
    }

    const delRes = await pool.query('DELETE FROM book_offers WHERE offer_id = $1 RETURNING offer_id', [
      offerId,
    ]);
    if (delRes.rowCount === 0) {
      throw new AppError('Offer not found', 404);
    }

    res.status(200).json({ deletedOfferId: offerId });
  } catch (err) {
    next(err);
  }
}

export async function listFeaturedStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await pool.query(`
      SELECT
        b.isbn,
        b.title,
        b.category,
        b.selling_price,
        b.cover_image_url,
        b.is_featured,
        COALESCE(
          ARRAY_AGG(a.name ORDER BY a.name ASC, a.author_id ASC)
          FILTER (WHERE a.name IS NOT NULL),
          ARRAY[]::TEXT[]
        ) AS authors
      FROM books b
      LEFT JOIN book_authors ba ON ba.isbn = b.isbn
      LEFT JOIN authors a ON a.author_id = ba.author_id
      GROUP BY b.isbn
      ORDER BY b.is_featured DESC, b.title ASC
    `);

    res.status(200).json({
      books: result.rows.map((r) => ({
        isbn: r.isbn,
        title: r.title,
        category: r.category,
        sellingPrice: Number(r.selling_price),
        coverImageUrl: r.cover_image_url ?? null,
        isFeatured: Boolean(r.is_featured),
        authors: Array.isArray(r.authors) ? r.authors : [],
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function setBookFeatured(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isbn = normalizeIsbn(req.params.isbn);
    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    if (typeof req.body?.isFeatured !== 'boolean') {
      throw new AppError('isFeatured must be a boolean', 400);
    }

    const updateRes = await pool.query(
      `UPDATE books
       SET is_featured = $1
       WHERE isbn = $2
       RETURNING isbn, title, is_featured`,
      [req.body.isFeatured, isbn]
    );

    if (updateRes.rowCount === 0) {
      throw new AppError('Book not found', 404);
    }

    res.status(200).json({
      book: {
        isbn: updateRes.rows[0].isbn,
        title: updateRes.rows[0].title,
        isFeatured: Boolean(updateRes.rows[0].is_featured),
      },
    });
  } catch (err) {
    next(err);
  }
}
