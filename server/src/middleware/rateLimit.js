import { rateLimit } from 'express-rate-limit';

export function createAuthRateLimiter({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.',
          details: null,
        },
      });
    },
  });
}

export const authRateLimiter = createAuthRateLimiter();
