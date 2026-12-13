import { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

function readTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseAuthorId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError('Invalid authorId', 400);
  }
  return id;
}

export async function listAuthors(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const search =
      typeof req.query.search === 'string' && req.query.search.trim()
        ? req.query.search.trim()
        : null;

    const result = await pool.query(
      `SELECT author_id, name
       FROM authors
       WHERE ($1::text IS NULL OR name ILIKE '%' || $1 || '%')
       ORDER BY name ASC, author_id ASC`,
      [search]
    );

    res.status(200).json({
      authors: result.rows.map((row) => ({
        authorId: row.author_id,
        name: row.name,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createAuthor(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const name = readTrimmedString(req.body?.name);
    if (!name || name.length > 200) {
      throw new AppError('Author name is required and must be at most 200 characters', 400);
    }

    const result = await pool.query(
      `INSERT INTO authors (name) VALUES ($1) RETURNING author_id, name`,
      [name]
    );

    res.status(201).json({
      author: {
        authorId: result.rows[0].author_id,
        name: result.rows[0].name,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAuthor(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorId = parseAuthorId(req.params.authorId);
    const name = readTrimmedString(req.body?.name);
    if (!name || name.length > 200) {
      throw new AppError('Author name is required and must be at most 200 characters', 400);
    }

    const result = await pool.query(
      `UPDATE authors SET name = $1 WHERE author_id = $2 RETURNING author_id, name`,
      [name, authorId]
    );

    if (result.rowCount === 0) {
      throw new AppError('Author not found', 404);
    }

    res.status(200).json({
      author: {
        authorId: result.rows[0].author_id,
        name: result.rows[0].name,
      },
    });
  } catch (err) {
    next(err);
  }
}
