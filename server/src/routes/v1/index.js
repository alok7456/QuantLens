import { Router } from 'express';
import healthRoutes from './healthRoutes.js';

const router = Router();

// ─── Mount route modules ────────────────────────────
router.use('/', healthRoutes);

// Future Phase 2+:
// router.use('/stocks', stockRoutes);
// router.use('/screen', screenRoutes);

export default router;
