import { Router, type RequestHandler } from 'express';
import { validate } from '../../shared/validation';
import { listUsersQuery, roleBody, statusBody, updateMeBody, userIdParams } from './dto/user.dto';
import type { UsersController } from './users.controller';

/** The auth middleware, given by index.ts (they come from the `auth` module). */
export interface UsersGuards {
  requireAuth: RequestHandler;
  optionalAuth: RequestHandler;
  requireAdmin: RequestHandler;
}

// Routes of the `users` module, with their full path under /api/v1 (module-contracts.md, "users").
// Order of each route: authentication -> role -> request validation -> controller.
// PUT /me/password is served by the `auth` module, which owns passwords and tokens.
export function createUsersRouter(controller: UsersController, guards: UsersGuards): Router {
  const { requireAuth, optionalAuth, requireAdmin } = guards;
  const router = Router();
  router.get('/me', requireAuth, controller.getMe);
  router.patch('/me', requireAuth, validate({ body: updateMeBody }), controller.updateMe);

  router.get('/users', requireAuth, requireAdmin, validate({ query: listUsersQuery }), controller.list);
  router.get('/users/:id', optionalAuth, validate({ params: userIdParams }), controller.getProfile);
  router.patch(
    '/users/:id/status',
    requireAuth,
    requireAdmin,
    validate({ params: userIdParams, body: statusBody }),
    controller.setStatus,
  );
  router.patch(
    '/users/:id/role',
    requireAuth,
    requireAdmin,
    validate({ params: userIdParams, body: roleBody }),
    controller.setRole,
  );
  return router;
}
