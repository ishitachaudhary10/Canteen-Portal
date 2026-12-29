import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from '../config/authCookie.js';
import { User } from '../models/User.js';
import { AppError } from './errorHandler.js';

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Your session has expired. Please log in again.');
    }

    // Re-read the user from MongoDB so deleted accounts cannot keep using an old token.
    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Account no longer exists.');
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
