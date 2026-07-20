import mongoose from 'mongoose';

/**
 * ═══════════════════════════════════════════════════════════════
 *  Stock Schema — Master metadata document for each tracked stock.
 * ═══════════════════════════════════════════════════════════════
 *
 * Design rationale:
 * - Stores ONLY fundamental/screening metrics, NOT historical prices.
 * - Historical prices live in the PriceBucket collection (bucket pattern).
 * - Every metric used for multi-factor screening has a dedicated index.
 * - Compound indexes cover the most common query shapes (sector+marketCap, etc.)
 * - Virtual field `fiftyTwoWeekPosition` provides derived data without storage cost.
 */

const stockSchema = new mongoose.Schema(
  {
    ticker: {
      type: String,
      required: [true, 'Ticker symbol is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    sector: {
      type: String,
      default: 'N/A',
      index: true,
    },
    industry: {
      type: String,
      default: 'N/A',
      index: true,
    },
    exchange: {
      type: String,
      default: 'N/A',
    },
    currency: {
      type: String,
      default: 'USD',
    },

    // ═══ Valuation Metrics ══════════════════════════════
    currentPrice: { type: Number, default: null },
    marketCap: { type: Number, default: null, index: true },
    enterpriseValue: { type: Number, default: null },

    // ═══ Valuation Ratios ═══════════════════════════════
    peRatio: { type: Number, default: null, index: true },
    forwardPE: { type: Number, default: null },
    pegRatio: { type: Number, default: null, index: true },
    priceToBook: { type: Number, default: null },
    priceToSales: { type: Number, default: null },
    evToRevenue: { type: Number, default: null },
    evToEbitda: { type: Number, default: null },

    // ═══ Profitability ══════════════════════════════════
    returnOnEquity: { type: Number, default: null, index: true },
    returnOnAssets: { type: Number, default: null },
    profitMargin: { type: Number, default: null },
    operatingMargin: { type: Number, default: null },
    grossMargin: { type: Number, default: null },

    // ═══ Financial Health ═══════════════════════════════
    debtToEquity: { type: Number, default: null, index: true },
    currentRatio: { type: Number, default: null },
    quickRatio: { type: Number, default: null },
    totalDebt: { type: Number, default: null },
    totalCash: { type: Number, default: null },

    // ═══ Dividend ═══════════════════════════════════════
    dividendYield: { type: Number, default: null, index: true },
    dividendRate: { type: Number, default: null },
    payoutRatio: { type: Number, default: null },
    exDividendDate: { type: Date, default: null },

    // ═══ Volatility & Risk ═════════════════════════════
    beta: { type: Number, default: null, index: true },
    fiftyTwoWeekHigh: { type: Number, default: null },
    fiftyTwoWeekLow: { type: Number, default: null },
    fiftyDayAverage: { type: Number, default: null },
    twoHundredDayAverage: { type: Number, default: null },

    // ═══ Volume ════════════════════════════════════════
    averageVolume: { type: Number, default: null },
    averageVolume10Day: { type: Number, default: null },

    // ═══ Growth ════════════════════════════════════════
    revenueGrowth: { type: Number, default: null },
    earningsGrowth: { type: Number, default: null },
    earningsQuarterlyGrowth: { type: Number, default: null },

    // ═══ Per-Share Data ════════════════════════════════
    eps: { type: Number, default: null },
    bookValue: { type: Number, default: null },
    revenuePerShare: { type: Number, default: null },

    // ═══ AI-Generated Summary ══════════════════════════
    aiSummary: {
      content: { type: String, default: null },
      generatedAt: { type: Date, default: null },
      model: { type: String, default: null },
    },

    // ═══ Fetch Metadata ════════════════════════════════
    lastFetchedAt: {
      type: Date,
      default: null,
      index: true,
    },
    fetchStatus: {
      type: String,
      enum: ['pending', 'queued', 'fetching', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    fetchError: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ═══════════════════════════════════════════════════════
//  Compound Indexes for Multi-Factor Screening Queries
// ═══════════════════════════════════════════════════════
//
// These cover the most common screener filter combinations.
// MongoDB uses the index prefix rule — { sector, marketCap }
// also satisfies queries filtering on sector alone.

stockSchema.index({ sector: 1, marketCap: -1 });
stockSchema.index({ sector: 1, peRatio: 1 });
stockSchema.index({ industry: 1, marketCap: -1 });
stockSchema.index({ dividendYield: -1, marketCap: -1 });
stockSchema.index({ returnOnEquity: -1, debtToEquity: 1 });
stockSchema.index({ pegRatio: 1, marketCap: -1 });
stockSchema.index({ beta: 1, dividendYield: -1 });

// ═══════════════════════════════════════════════════════
//  Virtual Fields (computed, not stored)
// ═══════════════════════════════════════════════════════

/**
 * Percentage position of current price within the 52-week range.
 * 0% = at 52-week low, 100% = at 52-week high.
 * Useful for "near-52-week-low" screener filters.
 */
stockSchema.virtual('fiftyTwoWeekPosition').get(function () {
  if (
    this.currentPrice != null &&
    this.fiftyTwoWeekHigh != null &&
    this.fiftyTwoWeekLow != null
  ) {
    const range = this.fiftyTwoWeekHigh - this.fiftyTwoWeekLow;
    if (range === 0) return 50; // Flat stock
    return ((this.currentPrice - this.fiftyTwoWeekLow) / range) * 100;
  }
  return null;
});

/**
 * Quick health indicator based on current ratio.
 */
stockSchema.virtual('financialHealth').get(function () {
  if (this.currentRatio == null) return 'unknown';
  if (this.currentRatio >= 2) return 'strong';
  if (this.currentRatio >= 1) return 'adequate';
  return 'weak';
});

const Stock = mongoose.model('Stock', stockSchema);

export default Stock;
