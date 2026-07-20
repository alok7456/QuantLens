import mongoose from 'mongoose';

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  PriceBucket Schema — Time-Series Bucket Pattern Implementation
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  ┌────────────────────────────────────────────────────────────────┐
 *  │  WHY THE BUCKET PATTERN?                                      │
 *  │                                                                │
 *  │  Naive approach: Store all prices in a single array per stock  │
 *  │    → 20 years × 252 trading days = 5,040 price objects         │
 *  │    → For 5,000 stocks = massive documents, hits 16MB limit     │
 *  │    → $push / $slice on large arrays = poor write performance   │
 *  │                                                                │
 *  │  Bucket approach: One document = one stock × one month         │
 *  │    → Each doc holds ~22 price points (< 10KB)                  │
 *  │    → Compound index { ticker, year, month } = O(1) lookups     │
 *  │    → Range queries (e.g., 6-month chart) fetch ~6 documents    │
 *  │    → Upserts are idempotent with date-based deduplication      │
 *  │    → NEVER hits the 16MB BSON document size limit              │
 *  └────────────────────────────────────────────────────────────────┘
 *
 *  Reference: https://www.mongodb.com/blog/post/building-with-patterns-the-bucket-pattern
 */

// ─── Sub-document schema for a single daily price point ────────
const pricePointSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Price date is required'],
    },
    open: {
      type: Number,
      required: [true, 'Open price is required'],
    },
    high: {
      type: Number,
      required: [true, 'High price is required'],
    },
    low: {
      type: Number,
      required: [true, 'Low price is required'],
    },
    close: {
      type: Number,
      required: [true, 'Close price is required'],
    },
    adjClose: {
      type: Number,
      default: null,
    },
    volume: {
      type: Number,
      required: [true, 'Volume is required'],
    },
  },
  { _id: false } // No _id for sub-documents to save storage
);

// ─── Main bucket document schema ──────────────────────────────
const priceBucketSchema = new mongoose.Schema(
  {
    ticker: {
      type: String,
      required: [true, 'Ticker symbol is required'],
      uppercase: true,
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Bucket year is required'],
      min: [1970, 'Year must be >= 1970'],
    },
    month: {
      type: Number,
      required: [true, 'Bucket month is required'],
      min: [1, 'Month must be between 1-12'],
      max: [12, 'Month must be between 1-12'],
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
    prices: {
      type: [pricePointSchema],
      default: [],
      validate: {
        validator(arr) {
          // A month has at most ~23 trading days + buffer for corrections
          return arr.length <= 35;
        },
        message: 'Monthly bucket cannot exceed 35 price points.',
      },
    },
  },
  {
    timestamps: true,
  }
);

// ═══════════════════════════════════════════════════════════════
//  Indexes
// ═══════════════════════════════════════════════════════════════

/**
 * Primary compound unique index — guarantees exactly one document
 * per ticker per month. Enables O(1) lookups.
 */
priceBucketSchema.index({ ticker: 1, year: 1, month: 1 }, { unique: true });

/**
 * Descending time index for efficiently fetching the most recent
 * buckets first (common for "last N months" chart queries).
 */
priceBucketSchema.index({ ticker: 1, year: -1, month: -1 });

// ═══════════════════════════════════════════════════════════════
//  Static Methods — Business Logic on the Model
// ═══════════════════════════════════════════════════════════════

/**
 * Idempotent bulk upsert of historical price points into monthly buckets.
 *
 * Algorithm:
 *   1. Group incoming price points by { year, month } → bucket map
 *   2. For each bucket:
 *      a. PULL any existing prices with matching dates (dedup)
 *      b. PUSH new prices, sorted by date ascending
 *   3. Ordered bulkWrite ensures pull < push per document
 *   4. Final pass recalculates `count` using $size aggregation pipeline
 *
 * This is fully idempotent — calling it twice with the same data is safe.
 *
 * @param {string} ticker        - Stock ticker symbol
 * @param {Array}  pricePoints   - Array of { date, open, high, low, close, adjClose, volume }
 * @returns {Object|null}        - MongoDB BulkWriteResult or null if no operations
 */
priceBucketSchema.statics.upsertPrices = async function (ticker, pricePoints) {
  if (!pricePoints || pricePoints.length === 0) return null;

  const normalizedTicker = ticker.toUpperCase().trim();
  const bucketMap = new Map();

  // ─── Step 1: Group price points into monthly buckets ─────
  for (const point of pricePoints) {
    const date = new Date(point.date);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1; // 1-indexed (Jan=1, Dec=12)
    const key = `${year}-${month}`;

    if (!bucketMap.has(key)) {
      bucketMap.set(key, { year, month, prices: [] });
    }

    bucketMap.get(key).prices.push({
      date,
      open: point.open,
      high: point.high,
      low: point.low,
      close: point.close,
      adjClose: point.adjClose ?? point.close,
      volume: point.volume,
    });
  }

  // ─── Step 2: Build ordered bulk operations ───────────────
  //     Pull must execute before Push for each bucket.
  //     `ordered: true` in bulkWrite guarantees sequential execution.
  const operations = [];
  const bucketKeys = [];

  for (const [, bucket] of bucketMap) {
    const filter = {
      ticker: normalizedTicker,
      year: bucket.year,
      month: bucket.month,
    };
    const datesToReplace = bucket.prices.map((p) => p.date);

    // Op A: Pull existing entries for these dates (or create empty doc via upsert)
    operations.push({
      updateOne: {
        filter,
        update: {
          $pull: { prices: { date: { $in: datesToReplace } } },
          $setOnInsert: {
            ticker: normalizedTicker,
            year: bucket.year,
            month: bucket.month,
            count: 0,
          },
        },
        upsert: true,
      },
    });

    // Op B: Push new prices, maintaining date sort order within the array
    operations.push({
      updateOne: {
        filter,
        update: {
          $push: {
            prices: {
              $each: bucket.prices,
              $sort: { date: 1 },
            },
          },
        },
      },
    });

    bucketKeys.push({ year: bucket.year, month: bucket.month });
  }

  // ─── Step 3: Execute ordered bulkWrite ───────────────────
  let result = null;
  if (operations.length > 0) {
    result = await this.bulkWrite(operations, { ordered: true });
  }

  // ─── Step 4: Recalculate `count` field using pipeline update
  //     Uses $size on the prices array for accuracy (no drift from $inc)
  if (bucketKeys.length > 0) {
    const countOps = bucketKeys.map(({ year, month }) => ({
      updateOne: {
        filter: { ticker: normalizedTicker, year, month },
        update: [
          {
            $set: {
              count: { $size: { $ifNull: ['$prices', []] } },
            },
          },
        ],
      },
    }));
    await this.bulkWrite(countOps, { ordered: false });
  }

  return result;
};

/**
 * Fetch historical prices for a ticker within a date range.
 *
 * Strategy:
 *   1. Compute the year/month boundaries of the requested range
 *   2. Fetch all buckets that overlap with the range (inclusive)
 *   3. Flatten the nested price arrays
 *   4. Filter to the exact date boundaries
 *   5. Return sorted ascending by date
 *
 * Performance: For a 1-year range, this reads ~12 documents (one per month).
 *
 * @param {string} ticker    - Stock ticker symbol
 * @param {Date|string} startDate - Range start (inclusive)
 * @param {Date|string} endDate   - Range end (inclusive)
 * @returns {Array} Flat array of price point objects, sorted by date asc
 */
priceBucketSchema.statics.getPriceRange = async function (ticker, startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const normalizedTicker = ticker.toUpperCase().trim();

  const startYear = start.getUTCFullYear();
  const startMonth = start.getUTCMonth() + 1;
  const endYear = end.getUTCFullYear();
  const endMonth = end.getUTCMonth() + 1;

  // Build a query that covers all months in the range
  // Handles the case where start and end are in the same year, or span multiple years
  let yearMonthFilter;

  if (startYear === endYear) {
    // Same year: simple month range
    yearMonthFilter = {
      year: startYear,
      month: { $gte: startMonth, $lte: endMonth },
    };
  } else {
    // Multi-year range: use $or for each boundary year + full intermediate years
    yearMonthFilter = {
      $or: [
        { year: startYear, month: { $gte: startMonth } },
        { year: { $gt: startYear, $lt: endYear } },
        { year: endYear, month: { $lte: endMonth } },
      ],
    };
  }

  const buckets = await this.find({
    ticker: normalizedTicker,
    ...yearMonthFilter,
  })
    .sort({ year: 1, month: 1 })
    .lean()
    .exec();

  // Flatten bucket arrays into a single sorted price list
  const prices = buckets
    .flatMap((bucket) => bucket.prices)
    .filter((p) => {
      const d = new Date(p.date);
      return d >= start && d <= end;
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return prices;
};

/**
 * Get the total number of price points stored for a ticker.
 * Uses the pre-computed `count` field for O(N) where N = number of buckets.
 *
 * @param {string} ticker
 * @returns {number}
 */
priceBucketSchema.statics.getTotalPriceCount = async function (ticker) {
  const result = await this.aggregate([
    { $match: { ticker: ticker.toUpperCase().trim() } },
    { $group: { _id: null, total: { $sum: '$count' } } },
  ]);
  return result.length > 0 ? result[0].total : 0;
};

const PriceBucket = mongoose.model('PriceBucket', priceBucketSchema);

export default PriceBucket;
