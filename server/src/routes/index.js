import { Router } from 'express';
import v1Routes from './v1/index.js';

const router = Router();

/**
 * API versioning via URL prefix.
 * All v1 routes are mounted under /api/v1.
 * Future API versions (v2, etc.) can be added as separate mounts.
 */
router.use('/v1', v1Routes);

export default router;
