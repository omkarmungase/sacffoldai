import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createInterview,
  getInterviewById,
  submitAnswer,
  completeInterview,
  deleteInterview,
  listHistory,
  getDashboard,
  compareSessions,
} from '../controllers/interviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/history', listHistory);
router.get('/compare', compareSessions);

router.post(
  '/',
  [
    body('role').trim().isLength({ min: 2, max: 100 }).withMessage('Job role is required'),
    body('experienceLevel')
      .isIn(['Beginner', 'Intermediate', 'Advanced'])
      .withMessage('Invalid experience level'),
    body('category')
      .isIn(['Technical', 'HR', 'Behavioural'])
      .withMessage('Invalid interview category'),
    body('programmingLanguage').optional().trim().isLength({ max: 60 }),
    body('totalQuestions')
      .isInt({ min: 1, max: 15 })
      .withMessage('Number of questions must be between 1 and 15'),
    body('timePerQuestionSeconds')
      .optional()
      .isInt({ min: 0, max: 1800 })
      .withMessage('Time per question must be between 0 and 1800 seconds'),
    body('aiProviderPreference').optional().isIn(['auto', 'openai', 'mistral']),
    validateRequest,
  ],
  createInterview
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid interview ID'), validateRequest],
  getInterviewById
);

router.post(
  '/:id/answer',
  [
    param('id').isMongoId().withMessage('Invalid interview ID'),
    body('questionNumber').isInt({ min: 1, max: 15 }).withMessage('Valid question number required'),
    body('answer').isString().withMessage('Answer must be a string'),
    body('timeSpentSeconds').optional().isInt({ min: 0, max: 7200 }),
    body('requestFollowUp').optional().isBoolean(),
    validateRequest,
  ],
  submitAnswer
);

router.post(
  '/:id/complete',
  [param('id').isMongoId().withMessage('Invalid interview ID'), validateRequest],
  completeInterview
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid interview ID'), validateRequest],
  deleteInterview
);

export default router;
