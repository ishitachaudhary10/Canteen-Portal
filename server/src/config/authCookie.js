import { env } from './env.js';

export const AUTH_COOKIE_NAME = 'cp_token';

// Convert simple duration strings (e.g. "7d", "24h", "30m") to milliseconds for cookie maxAge
// so the cookie expires at the same time as the JWT inside it.
export function parseDurationToMs(value) {
  const match = /^(\d+)([smhd])$/.exec(String(value).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return amount * unitMs;
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearAuthCookieOptions() {
  const { maxAge: _unused, ...rest } = getAuthCookieOptions();
  return rest;
}
