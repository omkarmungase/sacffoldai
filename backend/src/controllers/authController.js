import { User } from '../models/User.js';
import { signToken } from '../middleware/authMiddleware.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, targetRole, experienceLevel } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      profile: {
        targetRole: targetRole || 'Full Stack Developer',
        experienceLevel: experienceLevel || 'Intermediate',
      },
    });

    const token = signToken(user._id);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully',
      data: {
        token,
        user: user.toSafeJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged in successfully',
      data: {
        token,
        user: user.toSafeJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved',
    data: {
      user: req.user.toSafeJSON(),
    },
  });
}
