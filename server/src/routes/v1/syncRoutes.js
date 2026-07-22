import { Router } from 'express';
import syncController from '../../controllers/syncController.js';
import asyncHandler from '../../middlewares/asyncHandler.js';

const router = Router();

/**
 * @route   POST /api/v1/sync/batch
 * @desc    Add multiple stocks to the sync queue
 * @access  Public (Should be protected in production)
 */
router.post('/batch', asyncHandler(syncController.syncBatch));

/**
 * @route   POST /api/v1/sync/:ticker
 * @desc    Add a single stock to the sync queue
 * @access  Public (Should be protected in production)
 */
router.post('/:ticker', asyncHandler(syncController.syncSingle));

export default router;
