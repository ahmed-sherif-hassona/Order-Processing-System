import app from './app';
import { env } from './config/env';
import { checkDatabaseConnection, pool } from './db/pool';

async function startServer(): Promise<void> {
  await checkDatabaseConnection();

  const server = app.listen(env.port, () => {
    console.log(`Backend server listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
