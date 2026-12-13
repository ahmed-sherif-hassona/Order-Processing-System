import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy backend/.env.example to backend/.env and fill in your PostgreSQL settings.`
    );
  }
  return value;
}

const REPO_ROOT = path.resolve(__dirname, '../../..');

const FRESH_INIT_FILES = [
  'database/schema/schema.sql',
  'database/triggers/triggers.sql',
  'database/triggers/publisher_order_confirmation.sql',
  'database/procedures/procedures.sql',
  'database/queries/queries.sql',
  'database/sample_data/sample_data.sql',
  'database/sample_data/populate_book_descriptions.sql',
  'database/sample_data/homepage_sample_offers.sql',
];

const IDEMPOTENT_SYNC_FILES = [
  'database/schema/migration_add_cover_image.sql',
  'database/schema/migration_add_homepage_features.sql',
  'database/schema/migration_add_book_description.sql',
  'database/triggers/triggers.sql',
  'database/triggers/publisher_order_confirmation.sql',
  'database/procedures/procedures.sql',
  'database/queries/queries.sql',
  'database/sample_data/update_all_local_covers.sql',
  'database/sample_data/populate_book_descriptions.sql',
  'database/sample_data/homepage_sample_offers.sql',
];

async function runSqlFile(pool: Pool, relativePath: string): Promise<void> {
  const fullPath = path.join(REPO_ROOT, relativePath);
  const sql = fs.readFileSync(fullPath, 'utf8');
  await pool.query(sql);
  console.log(`  [OK] ${relativePath}`);
}

async function main(): Promise<void> {
  const host = requireEnv('PGHOST');
  const port = Number(process.env.PGPORT || 5432);
  const database = requireEnv('PGDATABASE');
  const user = requireEnv('PGUSER');
  const password = requireEnv('PGPASSWORD');

  const pool = new Pool({ host, port, database, user, password });

  try {
    const check = await pool.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name = 'users'
       ) AS exists`
    );

    const alreadyInitialized = Boolean(check.rows[0]?.exists);
    if (!alreadyInitialized) {
      console.log(`Initializing fresh database "${database}" on ${host}:${port}...`);
      for (const file of FRESH_INIT_FILES) {
        await runSqlFile(pool, file);
      }
      console.log('Fresh database initialization complete.');
    } else {
      console.log(
        `Database "${database}" already initialized. Running idempotent migrations and data sync...`
      );
      for (const file of IDEMPOTENT_SYNC_FILES) {
        await runSqlFile(pool, file);
      }
      console.log('Database sync complete (no duplicate data inserted).');
    }

    const summary = await pool.query<{ books: number; users: number; offers: number }>(
      `SELECT
         (SELECT COUNT(*)::int FROM books) AS books,
         (SELECT COUNT(*)::int FROM users) AS users,
         (SELECT COUNT(*)::int FROM book_offers) AS offers`
    );
    const row = summary.rows[0];
    console.log(
      `Summary -> books: ${row.books}, users: ${row.users}, book_offers: ${row.offers}`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
