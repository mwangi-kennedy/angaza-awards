import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import * as paymentController from '../controllers/payment.controller.js';

const router = Router();

// Public: start a vote + trigger the STK Push prompt.
router.post(
  '/stk-push',
  [
    body('nomineeName').trim().notEmpty().withMessage('Nominee name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('voterPhone')
      .trim()
      .matches(/^(?:\+?254|0)7\d{8}$/)
      .withMessage('Enter a valid Kenyan phone number'),
  ],
  validate,
  paymentController.initiateVotePayment,
);

// Safaricom calls this automatically — no auth, no validation chain (payload
// shape is Safaricom's, not ours).
router.post('/callback', paymentController.handleCallback);

// Public: frontend polls this while waiting for the user to complete payment.
router.get(
  '/status/:checkoutRequestId',
  [param('checkoutRequestId').trim().notEmpty()],
  validate,
  paymentController.getPaymentStatus,
);

export default router;
