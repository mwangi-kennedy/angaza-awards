import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import * as nominationController from '../controllers/nomination.controller.js';

const router = Router();

// Public: anyone can submit a nomination.
router.post(
  '/',
  [
    body('nomineeName').trim().notEmpty().withMessage('Nominee name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('submitterName').trim().notEmpty().withMessage('Your name is required'),
    body('submitterEmail').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('justification').optional().isLength({ max: 1000 }).withMessage('Justification must not exceed 1000 characters'),
  ],
  validate,
  nominationController.create,
);

// Public: list approved nominees only — this is what the voting UI calls.
router.get('/approved', nominationController.listApproved);

// Admin only: list all nominations (any status).
router.get('/', authenticate, authorize('admin'), nominationController.list);

// Admin only: approve / reject / move to review.
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid nomination id'),
    body('status')
      .isIn(['pending', 'under_review', 'approved', 'rejected'])
      .withMessage('Invalid status value'),
  ],
  validate,
  nominationController.updateStatus,
);

// Admin only: permanently delete a nomination record.
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid nomination id')],
  validate,
  nominationController.remove,
);

export default router;