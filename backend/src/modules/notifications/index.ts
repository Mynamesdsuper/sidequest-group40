import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import * as auth from '../auth';
import * as models from './models';
import { NotificationsController } from './notifications.controller';
import { createNotificationsRouter } from './notifications.routes';
import { NotificationRepository } from './services/notification.repository';
import { NotificationService } from './services/notification.service';
import { NotificationSubscribers } from './services/notification-subscribers';
import { attachGateway, createRealtimePort, userRoom } from './services/socket-gateway';

// Public API of the `notifications` module (owner P2, R06). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).
// TODO(R06A, P2): export the public API listed in README.md.

// The objects of the module, wired by hand (Dependency Injection). The service is built in register() because
// it needs the Clock of the app.
function register(ctx: ModuleContext): void {
  const service = new NotificationService(new NotificationRepository(), ctx.clock, () =>
    ctx.ports.getPort('realtime'),
  );
  // The real NotifierPort (Strategy): the other modules call getPort('notifier').notify(...).
  ctx.ports.bindPort('notifier', {
    notify: (userId, type, payload) => service.notify(userId, type, payload),
  });
  // The domain events of the other modules become notifications (Observer).
  new NotificationSubscribers(
    (userId, type, payload) => service.notify(userId, type, payload),
    () => ctx.ports.getPort('teamMembership'),
  ).subscribe(ctx.bus);
  ctx.router.use(createNotificationsRouter(new NotificationsController(service), auth.requireAuth));

  // No Socket.IO server in the tests that build only the HTTP app: the RealtimePort keeps its silent default.
  if (ctx.io) {
    const io = ctx.io;
    attachGateway(io, auth.authenticateToken);
    ctx.ports.bindPort('realtime', createRealtimePort(io));

    // Logout, password change and suspension end every session of the user (A-02, A-04): close their sockets.
    ctx.bus.subscribe('user.sessions.revoked', async ({ userId }) => {
      io.in(userRoom(userId)).disconnectSockets();
    });
  }
}

export const definition: ModuleDefinition = { name: 'notifications', register, models };
