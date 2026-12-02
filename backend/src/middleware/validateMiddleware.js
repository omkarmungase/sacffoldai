import { validationResult } from 'express-validator';
import { AppError } from '../utils/apiResponse.js';

export function validateRequest(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new AppError('Validation failed', 400, formatted));
  }
  return next();
}
