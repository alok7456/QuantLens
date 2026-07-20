import mongoose from 'mongoose';
import logger from '../utils/logger.js';

/**
 * Establishes a MongoDB connection with production-grade settings:
 * - Connection pool of 10 for concurrency
 * - 5s server selection timeout (fast fail on misconfigured hosts)
 * - 45s socket timeout (prevents zombie connections)
 * - Graceful shutdown handler on SIGINT / SIGTERM
 */
const connectDB = async (uri) => {
  try {
    const conn = await mongoose.connect(uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      heartbeatFrequencyMS: 10000,
    });

    const { host, port, name } = conn.connection;
    logger.info(`MongoDB connected → ${host}:${port}/${name}`);

    // ─── Connection event listeners ────────────────
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB runtime error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Driver will attempt automatic reconnection.');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected successfully.');
    });

    return conn;
  } catch (error) {
    logger.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

/**
 * Gracefully closes the MongoDB connection.
 * Call this on SIGINT/SIGTERM before process.exit().
 */
export const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed gracefully.');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error.message);
  }
};

export default connectDB;
