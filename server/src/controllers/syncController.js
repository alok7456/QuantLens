import { addSyncJob, addSyncJobsBatch } from '../jobs/index.js';
import ApiError from '../utils/ApiError.js';
import { Stock } from '../models/index.js';

const syncController = {
  /**
   * POST /api/v1/sync/:ticker
   * Adds a single stock to the sync queue.
   */
  syncSingle: async (req, res) => {
    const { ticker } = req.params;

    if (!ticker) {
      throw ApiError.badRequest('Ticker symbol is required');
    }

    // Mark as queued in DB before adding to BullMQ
    await Stock.findOneAndUpdate(
      { ticker: ticker.toUpperCase().trim() },
      { fetchStatus: 'queued' },
      { upsert: true }
    );

    await addSyncJob(ticker);

    res.status(202).json({
      success: true,
      message: `Sync job queued for ${ticker.toUpperCase()}`,
      data: { ticker: ticker.toUpperCase(), status: 'queued' },
    });
  },

  /**
   * POST /api/v1/sync/batch
   * Adds multiple stocks to the sync queue.
   */
  syncBatch: async (req, res) => {
    const { tickers } = req.body;

    if (!Array.isArray(tickers) || tickers.length === 0) {
      throw ApiError.badRequest('An array of tickers is required');
    }

    const normalizedTickers = tickers.map(t => t.toUpperCase().trim());

    // Mark all as queued
    await Stock.updateMany(
      { ticker: { $in: normalizedTickers } },
      { $set: { fetchStatus: 'queued' } },
      { upsert: true } // Mongoose updateMany with upsert only upserts one document. 
      // It's better to just do an unordered bulk write if we really wanted to upsert all, 
      // but BullMQ worker will upsert anyway. We'll just update existing for now.
    );

    await addSyncJobsBatch(normalizedTickers);

    res.status(202).json({
      success: true,
      message: `Queued ${normalizedTickers.length} stocks for synchronization. Note: Processing is rate-limited to 1 per 10 seconds.`,
      data: { tickers: normalizedTickers, count: normalizedTickers.length, status: 'queued' },
    });
  },
};

export default syncController;
