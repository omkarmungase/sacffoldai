import { User } from '../models/User.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function getProfile(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully',
    data: {
      user: req.user.toSafeJSON(),
    },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, profile } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (typeof name === 'string' && name.trim()) {
      user.name = name.trim();
    }

    if (profile && typeof profile === 'object') {
      const allowedFields = [
        'headline',
        'bio',
        'targetRole',
        'experienceLevel',
        'preferredLanguages',
        'location',
        'githubUrl',
        'linkedinUrl',
      ];

      for (const field of allowedFields) {
        if (profile[field] !== undefined) {
          user.profile[field] = profile[field];
        }
      }
    }

    await user.save();

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Profile updated successfully',
      data: {
        user: user.toSafeJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 400);
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Password updated successfully',
    });
  } catch (error) {
    return next(error);
  }
}
