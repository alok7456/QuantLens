import app from './app.js';
import env from './config/env.js';
import connectDB from './config/db.js';
import { disconnectDB } from './config/db.js';
import logger from './utils/logger.js';
import { syncQueue, syncWorker } from './jobs/index.js'; // Imports initialize BullMQ

/**
 * ═══════════════════════════════════════════════════════════════
 *  Server Entry Point
 * ═══════════════════════════════════════════════════════════════
 *
 * Startup sequence:
 *   1. Connect to MongoDB
 *   2. Start HTTP listener
 *   3. Register graceful shutdown handlers
 *
 * Separated from app.js so the Express app can be imported
 * independently for integration testing.
 */

const startServer = async () => {
  try {
    // ─── Step 1: Connect to MongoDB ───────────────────
    await connectDB(env.MONGODB_URI);

    // ─── Step 2: Start HTTP listener ──────────────────
    const server = app.listen(env.PORT, () => {
      logger.info('═══════════════════════════════════════════');
      logger.info(`  QuantLens API Server`);
      logger.info(`  Environment : ${env.NODE_ENV}`);
      logger.info(`  Port        : ${env.PORT}`);
      logger.info(`  CORS Origin : ${env.CORS_ORIGIN}`);
      logger.info('═══════════════════════════════════════════');
    });

    // ─── Step 3: Graceful shutdown ────────────────────
    const gracefulShutdown = async (signal) => {
      logger.info(`\n${signal} received. Starting graceful shutdown...`);

      // Close BullMQ worker & queue first so we stop processing new jobs
      try {
        await syncWorker.close();
        await syncQueue.close();
        logger.info('BullMQ worker and queue closed.');
      } catch (err) {
        logger.error('Error closing BullMQ:', err.message);
      }

      // Stop accepting new connections
      server.close(async () => {
        logger.info('HTTP server closed.');

        // Close database connection
        await disconnectDB();

        logger.info('Graceful shutdown complete. Exiting.');
        process.exit(0);
      });

      // Force exit if graceful shutdown takes too long
      setTimeout(() => {
        logger.error('Graceful shutdown timed out (10s). Forcing exit.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // ─── Catch unhandled promise rejections ───────────
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      // In production, you might want to exit and let the process manager restart
      // process.exit(1);
    });

    // ─── Catch uncaught exceptions ────────────────────
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
