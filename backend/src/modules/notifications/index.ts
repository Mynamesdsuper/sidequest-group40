import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import * as auth from '../auth';
import * as models from './models';
import { NotificationsController } from './notifications.controller';
import { createNotificationsRouter } from './notifications.routes';
import { NotificationRepository } from './services/notification.repository';
import { NotificationService } from './services/notification.service';

// Public API of the `notifications` module (owner P2, R06). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).
// TODO(R06A, P2): export the public API listed in README.md.

// The objects of the module, wired by hand (Dependency Injection). The service is built in register() because
// it needs the Clock of the app.
function register(ctx: ModuleContext): void {
  const service = new NotificationService(new NotificationRepository(), ctx.clock);
  ctx.router.use(createNotificationsRouter(new NotificationsController(service), auth.requireAuth));
}

export const definition: ModuleDefinition = { name: 'notifications', register, models };
