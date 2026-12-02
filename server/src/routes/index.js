import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import nominationRoutes from './nomination.routes.js';
import voteRoutes from './vote.routes.js';
import paymentRoutes from './payment.routes.js';
import cycleRoutes from './cycle.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/nominations', nominationRoutes);
router.use('/votes', voteRoutes);
router.use('/payments', paymentRoutes);
router.use('/cycles', cycleRoutes);

export default router;