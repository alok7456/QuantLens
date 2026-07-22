import { Worker } from 'bullmq';
import createRedisConnection from '../config/redis.js';
import logger from '../utils/logger.js';
import { SYNC_QUEUE_NAME } from './queue.js';
import stockFetcherService from '../services/stockFetcherService.js';
import { Stock, PriceBucket } from '../models/index.js';

/**
 * BullMQ Worker Job Processor
 * Processes stock synchronization jobs.
 */
const processSyncJob = async (job) => {
  const { ticker } = job.data;
  
  logger.info(`[Worker] Starting sync for ${ticker} (Job ID: ${job.id})`);

  try {
    // 1. Update status to fetching (if the stock already exists)
    await Stock.findOneAndUpdate(
      { ticker },
      { fetchStatus: 'fetching' },
      { new: true, upsert: true }
    );

    // 2. Fetch fundamentals
    const fundamentals = await stockFetcherService.fetchFundamentals(ticker);
    
    // 3. Update or create the Stock document with fundamentals
    fundamentals.fetchStatus = 'completed';
    fundamentals.lastFetchedAt = new Date();
    fundamentals.fetchError = null;
    
    await Stock.findOneAndUpdate(
      { ticker },
      { $set: fundamentals },
      { new: true, upsert: true }
    );

    // 4. Fetch historical prices (e.g., last 5 years)
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 5);
    const historicalPrices = await stockFetcherService.fetchHistorical(ticker, startDate);

    // 5. Upsert historical prices into the PriceBucket collection
    if (historicalPrices.length > 0) {
      await PriceBucket.upsertPrices(ticker, historicalPrices);
      logger.info(`[Worker] Upserted ${historicalPrices.length} historical prices for ${ticker}`);
    }

    logger.info(`[Worker] Successfully synced ${ticker}`);
    return { status: 'success', ticker };

  } catch (error) {
    logger.error(`[Worker] Failed to sync ${ticker}: ${error.message}`);
    
    // Mark stock as failed
    await Stock.findOneAndUpdate(
      { ticker },
      { 
        fetchStatus: 'failed', 
        fetchError: error.message,
        lastFetchedAt: new Date()
      },
      { upsert: true }
    );

    // Rethrow to let BullMQ handle retries
    throw error;
  }
};

/**
 * BullMQ Worker Instance
 * Configured with strict concurrency and rate limiting.
 */
export const syncWorker = new Worker(SYNC_QUEUE_NAME, processSyncJob, {
  connection: createRedisConnection('bull-worker'),
  concurrency: 1, // Process strictly one at a time per worker instance
  limiter: {
    max: 1,
    duration: 10000, // 1 job per 10 seconds to avoid IP block from Yahoo Finance
  },
  // Ensure that stalled jobs are moved back to wait
  settings: {
    stalledInterval: 30000,
    maxStalledCount: 1
  }
});

syncWorker.on('completed', (job) => {
  logger.debug(`[Worker] Job completed: ${job.id}`);
});

syncWorker.on('failed', (job, err) => {
  logger.warn(`[Worker] Job failed: ${job.id} - ${err.message}`);
});

syncWorker.on('error', (err) => {
  logger.error(`[Worker] Worker error: ${err.message}`);
});
