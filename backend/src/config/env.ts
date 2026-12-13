import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parsePort(name: string, fallback?: number): number {
  const raw = process.env[name]?.trim();
  if (!raw && fallback !== undefined) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid port value for environment variable: ${name}`);
  }
  return parsed;
}

export const env = {
  nodeEnv: process.env.NODE_ENV?.trim() || 'development',
  port: parsePort('PORT', 4000),
  sessionSecret: requireEnv('SESSION_SECRET'),
  sessionCookieName: 'bookstore.sid',
  db: {
    host: requireEnv('PGHOST'),
    port: parsePort('PGPORT', 5432),
    database: requireEnv('PGDATABASE'),
    user: requireEnv('PGUSER'),
    password: requireEnv('PGPASSWORD'),
  },
};
