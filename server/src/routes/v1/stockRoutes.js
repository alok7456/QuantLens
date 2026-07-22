import { Router } from 'express';
import stockController from '../../controllers/stockController.js';
import asyncHandler from '../../middlewares/asyncHandler.js';

const router = Router();

/**
 * @route   GET /api/v1/stocks/:ticker
 * @desc    Get complete fundamental profile of a stock
 * @access  Public
 */
router.get('/:ticker', asyncHandler(stockController.getStockProfile));

/**
 * @route   GET /api/v1/stocks/:ticker/chart
 * @desc    Get historical prices for charting (supports ?startDate & ?endDate)
 * @access  Public
 */
router.get('/:ticker/chart', asyncHandler(stockController.getStockChartData));

/**
 * @route   POST /api/v1/stocks/:ticker/summary
 * @desc    Trigger AI generation of stock summary via Gemini API
 * @access  Public (Should be protected or rate-limited strictly in production)
 */
router.post('/:ticker/summary', asyncHandler(stockController.generateAISummary));

export default router;
