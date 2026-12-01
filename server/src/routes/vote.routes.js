import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import * as voteController from '../controllers/vote.controller.js';

const router = Router();

// Public: cast a vote (now superseded by the payment-gated flow in
// payment.routes.js /stk-push — kept here only if you still want a
// free/manual vote path during testing. You can remove this route in
// production if all votes must go through payment.)
router.post(
  '/',
  [
    body('nomineeName').trim().notEmpty().withMessage('Nominee name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('voterPhone')
      .trim()
      .matches(/^(?:\+?254|0)7\d{8}$/)
      .withMessage('Enter a valid Kenyan phone number'),
  ],
  validate,
  voteController.cast,
);

// Public: live percentage tally — this is what the voting UI polls to show results.
router.get('/tally', voteController.tally);

// Admin only: raw vote log.
router.get('/', authenticate, authorize('admin'), voteController.list);

export default router;
