import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../../shared/errors';

// Brute-force protection on login and register (A-02, ADR 0006: express-rate-limit). Counted per client IP,
// in memory: enough for one server process.

export const LOGIN_LIMIT = { windowMs: 15 * 60 * 1000, limit: 10 };
export const REGISTER_LIMIT = { windowMs: 60 * 60 * 1000, limit: 20 };

const tooMany: RequestHandler = (_req, _res, next) => {
  next(new AppError(429, 'RATE_LIMITED', 'Too many attempts: try again later'));
};

export interface AuthRateLimits {
  login: RequestHandler;
  register: RequestHandler;
}

/** New counters for every app instance, so the tests do not share them. */
export function createAuthRateLimits(): AuthRateLimits {
  return {
    // Only FAILED logins count (skipSuccessfulRequests): someone guessing passwords is stopped after 10
    // wrong tries in 15 minutes, while normal users (and the E2E tests) can log in as often as they need.
    login: rateLimit({
      ...LOGIN_LIMIT,
      skipSuccessfulRequests: true,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: tooMany,
    }),
    // Every registration counts: at most 20 accounts per hour from the same address.
    register: rateLimit({
      ...REGISTER_LIMIT,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: tooMany,
    }),
  };
}
