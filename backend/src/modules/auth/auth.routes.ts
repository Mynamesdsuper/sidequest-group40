import { Router, type RequestHandler } from 'express';
import { validate } from '../../shared/validation';
import type { AuthController } from './auth.controller';
import type { AuthRateLimits } from './auth.rate-limits';
import { changePasswordBody, loginBody, registerBody } from './dto/auth.dto';

// Routes of the `auth` module, with their full path under /api/v1 (module-contracts.md, "auth").
// Order of each route: attempt limit or authentication -> request validation -> controller.
export function createAuthRouter(
  controller: AuthController,
  limits: AuthRateLimits,
  requireAuth: RequestHandler,
): Router {
  const router = Router();
  router.post('/auth/register', limits.register, validate({ body: registerBody }), controller.register);
  router.post('/auth/login', limits.login, validate({ body: loginBody }), controller.login);
  router.post('/auth/logout', requireAuth, controller.logout);
  // Listed under "users" in module-contracts.md, served here because passwords and tokens belong to auth.
  router.put('/me/password', requireAuth, validate({ body: changePasswordBody }), controller.changePassword);
  return router;
}
