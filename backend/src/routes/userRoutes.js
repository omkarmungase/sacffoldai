import { Router } from 'express';
import { body } from 'express-validator';
import { getProfile, updateProfile, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);

router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('profile.headline').optional().trim().isLength({ max: 120 }),
    body('profile.bio').optional().trim().isLength({ max: 600 }),
    body('profile.targetRole').optional().trim().isLength({ max: 80 }),
    body('profile.experienceLevel').optional().isIn(['Beginner', 'Intermediate', 'Advanced']),
    body('profile.preferredLanguages').optional().isArray({ max: 10 }),
    body('profile.location').optional().trim().isLength({ max: 80 }),
    body('profile.githubUrl').optional().trim().isLength({ max: 200 }),
    body('profile.linkedinUrl').optional().trim().isLength({ max: 200 }),
    validateRequest,
  ],
  updateProfile
);

router.put(
  '/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters'),
    validateRequest,
  ],
  changePassword
);

export default router;
