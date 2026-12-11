import app from './app';
import { env } from './config/env';
import { initializeDatabase } from './config/database';

async function startServer(): Promise<void> {
  await initializeDatabase();
  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
