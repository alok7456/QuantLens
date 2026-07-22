import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import syncRoutes from './syncRoutes.js';
import screenerRoutes from './screenerRoutes.js';
import stockRoutes from './stockRoutes.js';

const router = Router();

// ─── Mount route modules ────────────────────────────
router.use('/', healthRoutes);
router.use('/sync', syncRoutes);
router.use('/screen', screenerRoutes);
router.use('/stocks', stockRoutes);

// Future Phase 4+:
// router.use('/portfolio', portfolioRoutes);

export default router;
