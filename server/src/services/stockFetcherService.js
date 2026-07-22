import yahooFinance from 'yahoo-finance2';
import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

/**
 * Service to interact with yahoo-finance2.
 * Handles fetching, transforming, and validating raw data to match our Mongoose schema.
 */
const stockFetcherService = {
  /**
   * Fetch fundamental data (quote, summary detail, financial data).
   * Maps Yahoo Finance fields to our `Stock` schema.
   *
   * @param {string} ticker - The stock ticker (e.g., 'AAPL')
   * @returns {Object} Extracted fundamental metrics
   */
  async fetchFundamentals(ticker) {
    try {
      // suppressNotices is recommended by yahoo-finance2 to disable console warnings for API changes
      yahooFinance.suppressNotices(['yahooSurvey']);

      const queryOptions = {
        modules: ['summaryProfile', 'summaryDetail', 'financialData', 'defaultKeyStatistics', 'price'],
      };

      const result = await yahooFinance.quoteSummary(ticker, queryOptions);
      
      if (!result) {
        throw new Error(`No data returned for ticker: ${ticker}`);
      }

      const { summaryProfile = {}, summaryDetail = {}, financialData = {}, defaultKeyStatistics = {}, price = {} } = result;

      // Extract and map to our schema
      return {
        ticker: ticker.toUpperCase(),
        companyName: price.longName || price.shortName || ticker.toUpperCase(),
        sector: summaryProfile.sector || 'N/A',
        industry: summaryProfile.industry || 'N/A',
        exchange: price.exchangeName || 'N/A',
        currency: price.currency || 'USD',

        // Valuation
        currentPrice: financialData.currentPrice || summaryDetail.previousClose || null,
        marketCap: summaryDetail.marketCap || price.marketCap || null,
        enterpriseValue: defaultKeyStatistics.enterpriseValue || null,

        // Ratios
        peRatio: summaryDetail.trailingPE || null,
        forwardPE: summaryDetail.forwardPE || null,
        pegRatio: defaultKeyStatistics.pegRatio || null,
        priceToBook: defaultKeyStatistics.priceToBook || null,
        priceToSales: summaryDetail.priceToSalesTrailing12Months || null,
        evToRevenue: defaultKeyStatistics.enterpriseToRevenue || null,
        evToEbitda: defaultKeyStatistics.enterpriseToEbitda || null,

        // Profitability
        returnOnEquity: financialData.returnOnEquity || null,
        returnOnAssets: financialData.returnOnAssets || null,
        profitMargin: financialData.profitMargins || null,
        operatingMargin: financialData.operatingMargins || null,
        grossMargin: financialData.grossMargins || null,

        // Health
        debtToEquity: financialData.debtToEquity || null,
        currentRatio: financialData.currentRatio || null,
        quickRatio: financialData.quickRatio || null,
        totalDebt: financialData.totalDebt || null,
        totalCash: financialData.totalCash || null,

        // Dividend
        dividendYield: summaryDetail.dividendYield || null,
        dividendRate: summaryDetail.dividendRate || null,
        payoutRatio: summaryDetail.payoutRatio || null,
        exDividendDate: summaryDetail.exDividendDate ? new Date(summaryDetail.exDividendDate) : null,

        // Volatility & Risk
        beta: summaryDetail.beta || null,
        fiftyTwoWeekHigh: summaryDetail.fiftyTwoWeekHigh || null,
        fiftyTwoWeekLow: summaryDetail.fiftyTwoWeekLow || null,
        fiftyDayAverage: summaryDetail.fiftyDayAverage || null,
        twoHundredDayAverage: summaryDetail.twoHundredDayAverage || null,

        // Volume
        averageVolume: summaryDetail.averageVolume || null,
        averageVolume10Day: summaryDetail.averageVolume10days || null,

        // Growth
        revenueGrowth: financialData.revenueGrowth || null,
        earningsGrowth: financialData.earningsGrowth || null,
        earningsQuarterlyGrowth: defaultKeyStatistics.earningsQuarterlyGrowth || null,

        // Per Share
        eps: defaultKeyStatistics.trailingEps || null,
        bookValue: defaultKeyStatistics.bookValue || null,
        revenuePerShare: financialData.revenuePerShare || null,
      };
    } catch (error) {
      logger.error(`Error fetching fundamentals for ${ticker}: ${error.message}`);
      throw new ApiError(502, `Failed to fetch fundamental data for ${ticker}`, 'YAHOO_FINANCE_ERROR');
    }
  },

  /**
   * Fetch historical daily prices for a given date range.
   * Maps results to the format required by `PriceBucket.upsertPrices`.
   *
   * @param {string} ticker - The stock ticker
   * @param {Date|string} startDate - Range start
   * @param {Date|string} [endDate=new Date()] - Range end (defaults to today)
   * @returns {Array} Array of price points
   */
  async fetchHistorical(ticker, startDate, endDate = new Date()) {
    try {
      const period1 = new Date(startDate).toISOString().split('T')[0];
      const period2 = new Date(endDate).toISOString().split('T')[0];

      const queryOptions = {
        period1,
        period2,
        interval: '1d', // Daily prices
      };

      const result = await yahooFinance.historical(ticker, queryOptions);
      
      if (!result || result.length === 0) {
        logger.warn(`No historical data found for ${ticker} between ${period1} and ${period2}`);
        return [];
      }

      // Map to PriceBucket sub-document schema
      return result.map((item) => ({
        date: new Date(item.date),
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        adjClose: item.adjClose !== undefined ? item.adjClose : item.close,
        volume: item.volume,
      }));
    } catch (error) {
      logger.error(`Error fetching historical prices for ${ticker}: ${error.message}`);
      throw new ApiError(502, `Failed to fetch historical data for ${ticker}`, 'YAHOO_FINANCE_ERROR');
    }
  },
};

export default stockFetcherService;
