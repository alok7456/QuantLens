import { Queue } from 'bullmq';
import createRedisConnection from '../config/redis.js';
import logger from '../utils/logger.js';

// The queue name for syncing stock data
export const SYNC_QUEUE_NAME = 'stock-sync-queue';

/**
 * BullMQ Queue Instance
 * Uses our resilient Redis connection factory.
 */
export const syncQueue = new Queue(SYNC_QUEUE_NAME, {
  connection: createRedisConnection('bull-queue'),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, // 5s, 25s, 125s...
    },
    removeOnComplete: true, // Keep Redis clean
    removeOnFail: false,    // Keep failed jobs for inspection
  },
});

syncQueue.on('error', (err) => {
  logger.error(`BullMQ Queue Error [${SYNC_QUEUE_NAME}]: ${err.message}`);
});

/**
 * Helper to add a single ticker to the queue.
 * @param {string} ticker 
 */
export const addSyncJob = async (ticker) => {
  const normalizedTicker = ticker.toUpperCase().trim();
  
  // Job ID as ticker ensures we don't queue the same ticker multiple times concurrently
  // (BullMQ deduplicates by jobId within the active/waiting queues)
  await syncQueue.add(
    'sync-stock', 
    { ticker: normalizedTicker }, 
    { jobId: `sync-${normalizedTicker}-${Date.now()}` }
  );
  
  logger.info(`Added ${normalizedTicker} to sync queue.`);
};

/**
 * Helper to add multiple tickers efficiently.
 * @param {string[]} tickers 
 */
export const addSyncJobsBatch = async (tickers) => {
  const jobs = tickers.map((ticker) => {
    const normalizedTicker = ticker.toUpperCase().trim();
    return {
      name: 'sync-stock',
      data: { ticker: normalizedTicker },
      opts: { jobId: `sync-${normalizedTicker}-${Date.now()}` }
    };
  });

  await syncQueue.addBulk(jobs);
  logger.info(`Added batch of ${tickers.length} tickers to sync queue.`);
};
