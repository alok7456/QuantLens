import { GoogleGenerativeAI } from '@google/generative-ai';
import env from '../config/env.js';
import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

// Initialize the Google Generative AI client
const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

/**
 * AI Service using Google's Gemini API.
 */
const aiService = {
  /**
   * Generates a concise, professional summary for a given stock based on its fundamentals.
   * 
   * @param {Object} stock - The stock document containing fundamental metrics
   * @returns {Promise<Object>} An object containing the generated summary content and model info
   */
  generateStockSummary: async (stock) => {
    if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      throw new ApiError(500, 'Gemini API key is missing or not configured', 'AI_CONFIG_ERROR');
    }

    try {
      // Using gemini-1.5-flash as it is fast and well-suited for summarization
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `
        You are a Senior Quantitative Financial Analyst. Based on the following metrics for ${stock.companyName} (${stock.ticker}), write a concise, professional paragraph summarizing its valuation, profitability, and financial health. Do not hallucinate; use only the data provided. Avoid financial advice. If significant data is missing, note it briefly.

        Sector: ${stock.sector}
        Industry: ${stock.industry}
        Market Cap: ${stock.marketCap}
        P/E Ratio: ${stock.peRatio}
        P/B Ratio: ${stock.priceToBook}
        P/S Ratio: ${stock.priceToSales}
        ROE: ${stock.returnOnEquity}
        Profit Margin: ${stock.profitMargin}
        Debt to Equity: ${stock.debtToEquity}
        Current Ratio: ${stock.currentRatio}
        Dividend Yield: ${stock.dividendYield}
        52-Week High: ${stock.fiftyTwoWeekHigh}
        52-Week Low: ${stock.fiftyTwoWeekLow}
      `;

      logger.info(`[AI Service] Triggering summary generation for ${stock.ticker}`);
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return {
        content: text.trim(),
        model: 'gemini-1.5-flash',
        generatedAt: new Date(),
      };
    } catch (error) {
      logger.error(`[AI Service] Error generating summary for ${stock.ticker}: ${error.message}`);
      throw new ApiError(502, `Failed to generate AI summary from Gemini API: ${error.message}`, 'GEMINI_API_ERROR');
    }
  }
};

export default aiService;
