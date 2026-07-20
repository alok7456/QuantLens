import { Router } from 'express';
import healthController from '../../controllers/healthController.js';

const router = Router();

/**
 * @route   GET /api/v1/health
 * @desc    Liveness probe — system health overview
 * @access  Public
 */
router.get('/health', healthController.getHealth);

/**
 * @route   GET /api/v1/health/ready
 * @desc    Readiness probe — returns 503 if DB is down
 * @access  Public
 */
router.get('/health/ready', healthController.getReadiness);

export default router;
