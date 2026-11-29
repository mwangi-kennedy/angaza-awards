import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import * as voteController from '../controllers/vote.controller.js';

const router = Router();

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

router.get('/', voteController.list);
router.get('/tally', voteController.tally);

export default router;
