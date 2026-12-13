import { NextFunction, Request, Response } from 'express';
import { checkDatabaseConnection } from '../db/pool';

export async function getHealth(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await checkDatabaseConnection();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
    if (err instanceof Error && process.env.NODE_ENV === 'development') {
      console.error('Database health check failed:', err.message);
    }
    void next;
  }
}
