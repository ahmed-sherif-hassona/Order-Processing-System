import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { env } from './env';
import { pool } from '../db/pool';

const isProduction = env.nodeEnv === 'production';

// Use PostgreSQL session store in production; default MemoryStore is used only in development
const store = isProduction
  ? new (connectPgSimple(session))({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: true,
    })
  : undefined;

export const sessionCookieOptions: session.CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.cookieSecure,
  maxAge: 1000 * 60 * 60 * 24,
};

export const sessionMiddleware = session({
  name: env.sessionCookieName,
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  store,
  cookie: sessionCookieOptions,
});
