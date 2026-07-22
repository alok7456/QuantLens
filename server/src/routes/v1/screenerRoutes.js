import { Router } from 'express';
import screenerController from '../../controllers/screenerController.js';
import asyncHandler from '../../middlewares/asyncHandler.js';

const router = Router();

/**
 * @route   GET /api/v1/screen
 * @desc    Filter stocks using MongoDB operators (gte, lte, in, etc.)
 * @access  Public
 */
router.get('/', asyncHandler(screenerController.screenStocks));

/**
 * @route   GET /api/v1/screen/metadata
 * @desc    Get distinct categorical values for frontend dropdowns
 * @access  Public
 */
router.get('/metadata', asyncHandler(screenerController.getScreenerMetadata));

export default router;
