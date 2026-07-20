import IORedis from 'ioredis';
import logger from '../utils/logger.js';
import env from './env.js';

/**
 * Factory function to create Redis connections.
 * BullMQ requires `maxRetriesPerRequest: null` to prevent premature timeout
 * on blocking operations like BRPOPLPUSH used internally by the queue.
 *
 * @param {string} name - Descriptive label for logging (e.g., 'bull-worker', 'bull-queue')
 * @returns {IORedis} Configured IORedis instance
 */
const createRedisConnection = (name = 'default') => {
  const connection = new IORedis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy(times) {
      if (times > 10) {
        logger.error(`Redis [${name}]: Max reconnection attempts (10) exhausted.`);
        return null; // Stop retrying
      }
      const delay = Math.min(times * 500, 5000);
      logger.warn(`Redis [${name}]: Retrying connection in ${delay}ms (attempt ${times}/10)`);
      return delay;
    },
  });

  connection.on('connect', () => {
    logger.info(`Redis [${name}]: Connected → ${env.REDIS_HOST}:${env.REDIS_PORT}`);
  });

  connection.on('error', (err) => {
    logger.error(`Redis [${name}] error: ${err.message}`);
  });

  connection.on('close', () => {
    logger.warn(`Redis [${name}]: Connection closed.`);
  });

  return connection;
};

export default createRedisConnection;
