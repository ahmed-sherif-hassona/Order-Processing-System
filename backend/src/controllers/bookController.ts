import { NextFunction, Request, Response } from 'express';
import { PoolClient } from 'pg';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const VALID_CATEGORIES = new Set(['Science', 'Art', 'Religion', 'History', 'Geography']);
const ISBN_REGEX = /^([0-9]{9}[0-9X]|(978|979)[0-9]{10})$/;

function readTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeIsbn(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[-\s]/g, '').toUpperCase();
}

function parsePositiveInt(value: unknown, fieldName: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new AppError(`${fieldName} must be a positive integer`, 400);
  }
  return num;
}

function parseNonNegativeInt(value: unknown, fieldName: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new AppError(`${fieldName} must be a non-negative integer`, 400);
  }
  return num;
}

function parsePositiveNumber(value: unknown, fieldName: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new AppError(`${fieldName} must be greater than 0`, 400);
  }
  return num;
}

function parseAuthorIds(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AppError('A book must have at least one author', 400);
  }
  const uniqueIds = new Set<number>();
  for (const item of raw) {
    uniqueIds.add(parsePositiveInt(item, 'authorId'));
  }
  return Array.from(uniqueIds);
}

function parseOptionalCoverUrl(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') {
    throw new AppError('coverImageUrl must be a string or null', 400);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isHttp = /^https?:\/\/.+/.test(trimmed);
  const isSafeLocal = trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..');
  if (!isHttp && !isSafeLocal) {
    throw new AppError('coverImageUrl must be a valid http(s) URL or safe relative path', 400);
  }
  return trimmed;
}

function parseOptionalDescription(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') {
    throw new AppError('description must be a string or null', 400);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 2000) {
    throw new AppError('Description must be at most 2000 characters', 400);
  }
  return trimmed;
}

async function fetchBookDetails(client: PoolClient | typeof pool, isbn: string) {
  const bookResult = await client.query(
    `SELECT
       b.isbn,
       b.title,
       b.publication_year,
       b.selling_price,
       b.category,
       b.stock_quantity,
       b.minimum_stock,
       b.cover_image_url,
       b.description,
       p.publisher_id,
       p.name AS publisher_name,
       p.address AS publisher_address
     FROM books b
     JOIN publishers p ON p.publisher_id = b.publisher_id
     WHERE b.isbn = $1`,
    [isbn]
  );

  const row = bookResult.rows[0];
  if (!row) {
    return null;
  }

  const [authorsResult, phonesResult] = await Promise.all([
    client.query(
      `SELECT a.author_id, a.name
       FROM book_authors ba
       JOIN authors a ON a.author_id = ba.author_id
       WHERE ba.isbn = $1
       ORDER BY a.name ASC, a.author_id ASC`,
      [isbn]
    ),
    client.query(
      `SELECT phone_number
       FROM publisher_phones
       WHERE publisher_id = $1
       ORDER BY phone_number ASC`,
      [row.publisher_id]
    ),
  ]);

  return {
    isbn: row.isbn,
    title: row.title,
    publicationYear: row.publication_year,
    sellingPrice: Number(row.selling_price),
    category: row.category,
    stockQuantity: row.stock_quantity,
    minimumStock: row.minimum_stock,
    coverImageUrl: row.cover_image_url ?? null,
    description: row.description ?? null,
    publisher: {
      publisherId: row.publisher_id,
      name: row.publisher_name,
      address: row.publisher_address,
      phones: phonesResult.rows.map((p: { phone_number: string }) => p.phone_number),
    },
    authors: authorsResult.rows.map((a: { author_id: number; name: string }) => ({
      authorId: a.author_id,
      name: a.name,
    })),
  };
}

function mapBookPgError(err: unknown): AppError | null {
  const pgErr = err as { code?: string; constraint?: string; message?: string };
  if (pgErr.code === '23505' && pgErr.constraint === 'pk_books') {
    return new AppError('A book with this ISBN already exists', 409);
  }
  if (pgErr.code === '23503') {
    if (pgErr.constraint === 'fk_books_publisher') {
      return new AppError('Referenced publisher does not exist', 400);
    }
    if (pgErr.constraint === 'fk_book_authors_author') {
      return new AppError('One or more referenced authors do not exist', 400);
    }
  }
  if (pgErr.code === '23514' || pgErr.code === 'P0001') {
    return new AppError(pgErr.message || 'Invalid book data', 400);
  }
  return null;
}

export async function listBooks(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawIsbn = typeof req.query.isbn === 'string' ? req.query.isbn.trim() : '';
    const isbn = rawIsbn ? normalizeIsbn(rawIsbn) : null;
    const title = typeof req.query.title === 'string' && req.query.title.trim() ? req.query.title.trim() : null;
    const category =
      typeof req.query.category === 'string' && req.query.category.trim() ? req.query.category.trim() : null;
    const author = typeof req.query.author === 'string' && req.query.author.trim() ? req.query.author.trim() : null;
    const publisher =
      typeof req.query.publisher === 'string' && req.query.publisher.trim() ? req.query.publisher.trim() : null;

    if (category && !VALID_CATEGORIES.has(category)) {
      throw new AppError('Invalid category', 400);
    }

    const page = req.query.page !== undefined ? parsePositiveInt(req.query.page, 'page') : 1;
    const limit = req.query.limit !== undefined ? parsePositiveInt(req.query.limit, 'limit') : 20;
    if (limit > 100) {
      throw new AppError('limit must be at most 100', 400);
    }
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT *, COUNT(*) OVER()::int AS total_count
       FROM search_books($1, $2, $3, $4, $5)
       LIMIT $6 OFFSET $7`,
      [isbn, title, category, author, publisher, limit, offset]
    );

    const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
    const books = result.rows.map((row) => ({
      isbn: row.isbn,
      title: row.title,
      category: row.category,
      publicationYear: row.publication_year,
      sellingPrice: Number(row.selling_price),
      stockQuantity: row.stock_quantity,
      minimumStock: row.minimum_stock,
      coverImageUrl: row.cover_image_url ?? null,
      description: row.description ?? null,
      publisherName: row.publisher_name,
      authors: row.authors ? row.authors.split(', ') : [],
    }));

    res.status(200).json({
      books,
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookByIsbn(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isbn = normalizeIsbn(req.params.isbn);
    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    const book = await fetchBookDetails(pool, isbn);
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    res.status(200).json({ book });
  } catch (err) {
    next(err);
  }
}

export async function createBook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const isbn = normalizeIsbn(req.body?.isbn);
    const title = readTrimmedString(req.body?.title);
    const publisherId = parsePositiveInt(req.body?.publisherId ?? req.body?.publisher_id, 'publisherId');
    const publicationYear = parsePositiveInt(
      req.body?.publicationYear ?? req.body?.publication_year,
      'publicationYear'
    );
    const sellingPrice = parsePositiveNumber(
      req.body?.sellingPrice ?? req.body?.selling_price,
      'sellingPrice'
    );
    const category = readTrimmedString(req.body?.category);
    const stockQuantity =
      req.body?.stockQuantity !== undefined || req.body?.stock_quantity !== undefined
        ? parseNonNegativeInt(req.body?.stockQuantity ?? req.body?.stock_quantity, 'stockQuantity')
        : 0;
    const minimumStock =
      req.body?.minimumStock !== undefined || req.body?.minimum_stock !== undefined
        ? parseNonNegativeInt(req.body?.minimumStock ?? req.body?.minimum_stock, 'minimumStock')
        : 0;
    const authorIds = parseAuthorIds(req.body?.authorIds ?? req.body?.author_ids);
    const coverImageUrl = parseOptionalCoverUrl(
      req.body?.coverImageUrl ?? req.body?.cover_image_url
    );
    const description = parseOptionalDescription(req.body?.description);

    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('ISBN must be a valid normalized ISBN-10 or ISBN-13', 400);
    }
    if (!title || title.length > 255) {
      throw new AppError('Title is required and must be at most 255 characters', 400);
    }
    if (!VALID_CATEGORIES.has(category)) {
      throw new AppError('Category must be Science, Art, Religion, History, or Geography', 400);
    }

    await client.query('BEGIN');

    await client.query(
      `INSERT INTO books (
         isbn, title, publisher_id, publication_year, selling_price,
         category, stock_quantity, minimum_stock, cover_image_url, description
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        isbn,
        title,
        publisherId,
        publicationYear,
        sellingPrice,
        category,
        stockQuantity,
        minimumStock,
        coverImageUrl,
        description,
      ]
    );

    for (const authorId of authorIds) {
      await client.query(
        `INSERT INTO book_authors (isbn, author_id) VALUES ($1, $2)`,
        [isbn, authorId]
      );
    }

    const book = await fetchBookDetails(client, isbn);
    await client.query('COMMIT');

    res.status(201).json({ book });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    const mapped = mapBookPgError(err);
    next(mapped ?? err);
  } finally {
    client.release();
  }
}

export async function updateBook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const isbn = normalizeIsbn(req.params.isbn);
    if (!ISBN_REGEX.test(isbn)) {
      throw new AppError('Invalid ISBN format', 400);
    }

    const hasTitle = req.body?.title !== undefined;
    const hasPublisher = req.body?.publisherId !== undefined || req.body?.publisher_id !== undefined;
    const hasYear = req.body?.publicationYear !== undefined || req.body?.publication_year !== undefined;
    const hasPrice = req.body?.sellingPrice !== undefined || req.body?.selling_price !== undefined;
    const hasCategory = req.body?.category !== undefined;
    const hasStock = req.body?.stockQuantity !== undefined || req.body?.stock_quantity !== undefined;
    const hasMinStock = req.body?.minimumStock !== undefined || req.body?.minimum_stock !== undefined;
    const hasAuthors = req.body?.authorIds !== undefined || req.body?.author_ids !== undefined;
    const hasCover =
      req.body?.coverImageUrl !== undefined || req.body?.cover_image_url !== undefined;
    const hasDescription = req.body?.description !== undefined;

    if (
      !hasTitle &&
      !hasPublisher &&
      !hasYear &&
      !hasPrice &&
      !hasCategory &&
      !hasStock &&
      !hasMinStock &&
      !hasAuthors &&
      !hasCover &&
      !hasDescription
    ) {
      throw new AppError('At least one field must be provided for update', 400);
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (hasTitle) {
      const title = readTrimmedString(req.body.title);
      if (!title || title.length > 255) {
        throw new AppError('Title must be non-empty and at most 255 characters', 400);
      }
      values.push(title);
      updates.push(`title = $${values.length}`);
    }

    if (hasPublisher) {
      const publisherId = parsePositiveInt(req.body.publisherId ?? req.body.publisher_id, 'publisherId');
      values.push(publisherId);
      updates.push(`publisher_id = $${values.length}`);
    }

    if (hasYear) {
      const publicationYear = parsePositiveInt(
        req.body.publicationYear ?? req.body.publication_year,
        'publicationYear'
      );
      values.push(publicationYear);
      updates.push(`publication_year = $${values.length}`);
    }

    if (hasPrice) {
      const sellingPrice = parsePositiveNumber(
        req.body.sellingPrice ?? req.body.selling_price,
        'sellingPrice'
      );
      values.push(sellingPrice);
      updates.push(`selling_price = $${values.length}`);
    }

    if (hasCategory) {
      const category = readTrimmedString(req.body.category);
      if (!VALID_CATEGORIES.has(category)) {
        throw new AppError('Category must be Science, Art, Religion, History, or Geography', 400);
      }
      values.push(category);
      updates.push(`category = $${values.length}`);
    }

    if (hasStock) {
      const stockQuantity = parseNonNegativeInt(
        req.body.stockQuantity ?? req.body.stock_quantity,
        'stockQuantity'
      );
      values.push(stockQuantity);
      updates.push(`stock_quantity = $${values.length}`);
    }

    if (hasMinStock) {
      const minimumStock = parseNonNegativeInt(
        req.body.minimumStock ?? req.body.minimum_stock,
        'minimumStock'
      );
      values.push(minimumStock);
      updates.push(`minimum_stock = $${values.length}`);
    }

    if (hasCover) {
      const coverImageUrl = parseOptionalCoverUrl(
        req.body.coverImageUrl ?? req.body.cover_image_url
      );
      values.push(coverImageUrl);
      updates.push(`cover_image_url = $${values.length}`);
    }

    if (hasDescription) {
      const description = parseOptionalDescription(req.body.description);
      values.push(description);
      updates.push(`description = $${values.length}`);
    }

    const authorIds = hasAuthors ? parseAuthorIds(req.body.authorIds ?? req.body.author_ids) : null;

    await client.query('BEGIN');

    const exists = await client.query('SELECT isbn FROM books WHERE isbn = $1 FOR UPDATE', [isbn]);
    if (exists.rowCount === 0) {
      throw new AppError('Book not found', 404);
    }

    if (updates.length > 0) {
      values.push(isbn);
      await client.query(
        `UPDATE books SET ${updates.join(', ')} WHERE isbn = $${values.length}`,
        values
      );
    }

    if (authorIds) {
      await client.query('DELETE FROM book_authors WHERE isbn = $1', [isbn]);
      for (const authorId of authorIds) {
        await client.query(
          'INSERT INTO book_authors (isbn, author_id) VALUES ($1, $2)',
          [isbn, authorId]
        );
      }
    }

    const book = await fetchBookDetails(client, isbn);
    await client.query('COMMIT');

    res.status(200).json({ book });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    const mapped = mapBookPgError(err);
    next(mapped ?? err);
  } finally {
    client.release();
  }
}
