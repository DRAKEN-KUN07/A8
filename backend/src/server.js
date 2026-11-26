import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDB();
  const app = createApp();

  const server = app.listen(PORT, () => {
    console.log(`[Server] To-Do List API running on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[Server] Failed to start:', err.message);
  process.exit(1);
});
