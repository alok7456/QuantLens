import { Stock, PriceBucket } from '../models/index.js';
import aiService from '../services/aiService.js';
import ApiError from '../utils/ApiError.js';

const stockController = {
  /**
   * GET /api/v1/stocks/:ticker
   * Fetches the full profile for a single stock, including fundamental data.
   */
  getStockProfile: async (req, res) => {
    const { ticker } = req.params;
    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() }).lean();

    if (!stock) {
      throw ApiError.notFound(`Stock profile not found for ticker: ${ticker}`);
    }

    res.status(200).json({
      success: true,
      data: stock,
    });
  },

  /**
   * GET /api/v1/stocks/:ticker/chart
   * Fetches historical price data for charting.
   * Query params: ?startDate=2020-01-01&endDate=2024-01-01
   */
  getStockChartData: async (req, res) => {
    const { ticker } = req.params;
    
    // Default to last 1 year if dates not provided
    const defaultEnd = new Date();
    const defaultStart = new Date();
    defaultStart.setFullYear(defaultStart.getFullYear() - 1);
    
    const startDate = req.query.startDate ? new Date(req.query.startDate) : defaultStart;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : defaultEnd;

    const prices = await PriceBucket.getPriceRange(ticker, startDate, endDate);

    res.status(200).json({
      success: true,
      meta: {
        ticker: ticker.toUpperCase(),
        startDate,
        endDate,
        count: prices.length,
      },
      data: prices,
    });
  },

  /**
   * POST /api/v1/stocks/:ticker/summary
   * Triggers the generation of an AI summary using Google Gemini.
   */
  generateAISummary: async (req, res) => {
    const { ticker } = req.params;
    
    // Find the stock
    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    
    if (!stock) {
      throw ApiError.notFound(`Cannot generate summary. Stock not found: ${ticker}`);
    }

    // Call the AI Service
    const aiSummary = await aiService.generateStockSummary(stock);
    
    // Save the summary back to the database
    stock.aiSummary = aiSummary;
    await stock.save();

    res.status(200).json({
      success: true,
      message: `AI Summary generated successfully for ${stock.ticker}`,
      data: aiSummary,
    });
  }
};

export default stockController;
