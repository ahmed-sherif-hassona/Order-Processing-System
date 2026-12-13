import { NextFunction, Request, Response } from 'express';
import { PoolClient } from 'pg';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

function readTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePublisherId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError('Invalid publisherId', 400);
  }
  return id;
}

function parsePhones(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AppError('A publisher must have at least one phone number', 400);
  }
  const uniquePhones = new Set<string>();
  for (const item of raw) {
    const phone = readTrimmedString(item);
    if (!phone || phone.length > 30) {
      throw new AppError('Each phone number must be non-empty and at most 30 characters', 400);
    }
    uniquePhones.add(phone);
  }
  return Array.from(uniquePhones);
}

async function fetchPublisher(client: PoolClient | typeof pool, publisherId: number) {
  const pubResult = await client.query(
    `SELECT publisher_id, name, address
     FROM publishers
     WHERE publisher_id = $1`,
    [publisherId]
  );

  const row = pubResult.rows[0];
  if (!row) {
    return null;
  }

  const phonesResult = await client.query(
    `SELECT phone_number
     FROM publisher_phones
     WHERE publisher_id = $1
     ORDER BY phone_number ASC`,
    [publisherId]
  );

  return {
    publisherId: row.publisher_id,
    name: row.name,
    address: row.address,
    phones: phonesResult.rows.map((p: { phone_number: string }) => p.phone_number),
  };
}

export async function listPublishers(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT
         p.publisher_id,
         p.name,
         p.address,
         COALESCE(
           ARRAY_AGG(pp.phone_number ORDER BY pp.phone_number) FILTER (WHERE pp.phone_number IS NOT NULL),
           '{}'
         ) AS phones
       FROM publishers p
       LEFT JOIN publisher_phones pp ON pp.publisher_id = p.publisher_id
       GROUP BY p.publisher_id, p.name, p.address
       ORDER BY p.name ASC, p.publisher_id ASC`
    );

    res.status(200).json({
      publishers: result.rows.map((row) => ({
        publisherId: row.publisher_id,
        name: row.name,
        address: row.address,
        phones: row.phones,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createPublisher(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const name = readTrimmedString(req.body?.name);
    const address = readTrimmedString(req.body?.address);
    const phones = parsePhones(req.body?.phones);

    if (!name || name.length > 200) {
      throw new AppError('Publisher name is required and must be at most 200 characters', 400);
    }
    if (!address) {
      throw new AppError('Publisher address is required', 400);
    }

    await client.query('BEGIN');

    const inserted = await client.query(
      `INSERT INTO publishers (name, address) VALUES ($1, $2) RETURNING publisher_id`,
      [name, address]
    );
    const publisherId: number = inserted.rows[0].publisher_id;

    for (const phone of phones) {
      await client.query(
        `INSERT INTO publisher_phones (publisher_id, phone_number) VALUES ($1, $2)`,
        [publisherId, phone]
      );
    }

    const publisher = await fetchPublisher(client, publisherId);
    await client.query('COMMIT');

    res.status(201).json({ publisher });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505' && pgErr.constraint === 'uq_publishers_name') {
      next(new AppError('Publisher with this name already exists', 409));
      return;
    }
    next(err);
  } finally {
    client.release();
  }
}

export async function updatePublisher(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const publisherId = parsePublisherId(req.params.publisherId);
    const hasName = req.body?.name !== undefined;
    const hasAddress = req.body?.address !== undefined;
    const hasPhones = req.body?.phones !== undefined;

    if (!hasName && !hasAddress && !hasPhones) {
      throw new AppError('At least one field must be provided for update', 400);
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (hasName) {
      const name = readTrimmedString(req.body.name);
      if (!name || name.length > 200) {
        throw new AppError('Publisher name must be non-empty and at most 200 characters', 400);
      }
      values.push(name);
      updates.push(`name = $${values.length}`);
    }

    if (hasAddress) {
      const address = readTrimmedString(req.body.address);
      if (!address) {
        throw new AppError('Publisher address must be non-empty', 400);
      }
      values.push(address);
      updates.push(`address = $${values.length}`);
    }

    const phones = hasPhones ? parsePhones(req.body.phones) : null;

    await client.query('BEGIN');

    const exists = await client.query(
      'SELECT publisher_id FROM publishers WHERE publisher_id = $1 FOR UPDATE',
      [publisherId]
    );
    if (exists.rowCount === 0) {
      throw new AppError('Publisher not found', 404);
    }

    if (updates.length > 0) {
      values.push(publisherId);
      await client.query(
        `UPDATE publishers SET ${updates.join(', ')} WHERE publisher_id = $${values.length}`,
        values
      );
    }

    if (phones) {
      await client.query('DELETE FROM publisher_phones WHERE publisher_id = $1', [publisherId]);
      for (const phone of phones) {
        await client.query(
          'INSERT INTO publisher_phones (publisher_id, phone_number) VALUES ($1, $2)',
          [publisherId, phone]
        );
      }
    }

    const publisher = await fetchPublisher(client, publisherId);
    await client.query('COMMIT');

    res.status(200).json({ publisher });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505' && pgErr.constraint === 'uq_publishers_name') {
      next(new AppError('Publisher with this name already exists', 409));
      return;
    }
    next(err);
  } finally {
    client.release();
  }
}

export async function addPublisherPhone(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const publisherId = parsePublisherId(req.params.publisherId);
    const phone = readTrimmedString(req.body?.phoneNumber ?? req.body?.phone_number ?? req.body?.phone);
    if (!phone || phone.length > 30) {
      throw new AppError('Phone number is required and must be at most 30 characters', 400);
    }

    const exists = await pool.query('SELECT 1 FROM publishers WHERE publisher_id = $1', [publisherId]);
    if (exists.rowCount === 0) {
      throw new AppError('Publisher not found', 404);
    }

    await pool.query(
      `INSERT INTO publisher_phones (publisher_id, phone_number) VALUES ($1, $2)`,
      [publisherId, phone]
    );

    const publisher = await fetchPublisher(pool, publisherId);
    res.status(201).json({ publisher });
  } catch (err) {
    const pgErr = err as { code?: string; constraint?: string };
    if (pgErr.code === '23505' && pgErr.constraint === 'pk_publisher_phones') {
      next(new AppError('Phone number already exists for this publisher', 409));
      return;
    }
    next(err);
  }
}

export async function deletePublisherPhone(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const publisherId = parsePublisherId(req.params.publisherId);
    const phone = readTrimmedString(req.params.phoneNumber);
    if (!phone) {
      throw new AppError('Phone number is required', 400);
    }

    await client.query('BEGIN');

    const pub = await client.query(
      'SELECT publisher_id FROM publishers WHERE publisher_id = $1 FOR UPDATE',
      [publisherId]
    );
    if (pub.rowCount === 0) {
      throw new AppError('Publisher not found', 404);
    }

    const phonesRes = await client.query(
      'SELECT phone_number FROM publisher_phones WHERE publisher_id = $1',
      [publisherId]
    );
    const existingPhones = phonesRes.rows.map((r: { phone_number: string }) => r.phone_number);

    if (!existingPhones.includes(phone)) {
      throw new AppError('Phone number not found for this publisher', 404);
    }
    if (existingPhones.length <= 1) {
      throw new AppError('Publisher must have at least one phone number', 400);
    }

    await client.query(
      'DELETE FROM publisher_phones WHERE publisher_id = $1 AND phone_number = $2',
      [publisherId, phone]
    );

    const publisher = await fetchPublisher(client, publisherId);
    await client.query('COMMIT');

    res.status(200).json({ publisher });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(err);
  } finally {
    client.release();
  }
}
