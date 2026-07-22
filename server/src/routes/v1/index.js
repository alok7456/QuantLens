import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import syncRoutes from './syncRoutes.js';

const router = Router();

// ─── Mount route modules ────────────────────────────
router.use('/', healthRoutes);
router.use('/sync', syncRoutes);

// Future Phase 3+:
// router.use('/stocks', stockRoutes);
// router.use('/screen', screenRoutes);

export default router;
