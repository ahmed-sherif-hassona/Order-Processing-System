import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy backend/.env.example to backend/.env and configure it.`
    );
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

function parseOptionalBoolean(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  throw new Error(`Invalid boolean value for environment variable: ${name}`);
}

const nodeEnv = process.env.NODE_ENV?.trim() || 'development';

export const env = {
  nodeEnv,
  port: parsePort('PORT', 4000),
  sessionSecret: requireEnv('SESSION_SECRET'),
  sessionCookieName: 'bookstore.sid',
  cookieSecure: parseOptionalBoolean('COOKIE_SECURE', nodeEnv === 'production'),
  db: {
    host: requireEnv('PGHOST'),
    port: parsePort('PGPORT', 5432),
    database: requireEnv('PGDATABASE'),
    user: requireEnv('PGUSER'),
    password: requireEnv('PGPASSWORD'),
  },
};
