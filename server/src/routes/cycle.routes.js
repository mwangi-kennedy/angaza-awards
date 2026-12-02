import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import * as cycleController from '../controllers/cycle.controller.js';

const router = Router();

// Admin only: close the current voting cycle — archives everything,
// then wipes the live nominations/votes collections.
router.post(
  '/close',
  authenticate,
  authorize('admin'),
  [body('label').optional().trim().isLength({ max: 60 }).withMessage('Label must not exceed 60 characters')],
  validate,
  cycleController.closeCycle,
);

// Admin only: list past archived cycles.
router.get('/', authenticate, authorize('admin'), cycleController.listCycles);

// Admin only: retrieve one archived cycle's full data.
router.get(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid cycle id')],
  validate,
  cycleController.getCycle,
);

export default router;
