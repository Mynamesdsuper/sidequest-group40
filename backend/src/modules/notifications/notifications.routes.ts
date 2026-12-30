import { Router, type RequestHandler } from 'express';
import { validate } from '../../shared/validation';
import { listNotificationsQuery, notificationIdParams } from './dto/notification.dto';
import type { NotificationsController } from './notifications.controller';

// Routes of the `notifications` module, with their full path under /api/v1 (module-contracts.md, "notifications").
// Order of each route: authentication -> request validation -> controller. All of them are for the caller only.
export function createNotificationsRouter(
  controller: NotificationsController,
  requireAuth: RequestHandler,
): Router {
  const router = Router();
  router.get('/me/notifications', requireAuth, validate({ query: listNotificationsQuery }), controller.list);
  router.post('/me/notifications/read-all', requireAuth, controller.markAllRead);
  router.post(
    '/me/notifications/:id/read',
    requireAuth,
    validate({ params: notificationIdParams }),
    controller.markRead,
  );
  return router;
}
