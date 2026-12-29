import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../config/authCookie.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';

const BCRYPT_ROUNDS = 12;

function signToken(user) {
  // Put only the subject id and role in the JWT; never store PII or password hashes.
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ name, email, passwordHash, role });

    res.cookie(AUTH_COOKIE_NAME, signToken(user), getAuthCookieOptions());
    return res.status(201).json({ user: serializeUser(user) });
  } catch (err) {
    if (err && err.code === 11000) {
      return next(new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.'));
    }
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // Explicitly include passwordHash only for verification.
    const user = await User.findOne({ email }).select('+passwordHash');
    const isMatch = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !isMatch) {
      // Return the same error for unknown email and wrong password to avoid account enumeration.
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    res.cookie(AUTH_COOKIE_NAME, signToken(user), getAuthCookieOptions());
    return res.status(200).json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
  return res.status(200).json({ ok: true });
}

export function getMe(req, res) {
  return res.status(200).json({ user: serializeUser(req.user) });
}
