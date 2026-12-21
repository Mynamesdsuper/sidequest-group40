import type { Request, Response } from 'express';
import type { Viewer } from '../../shared/ports';
import { validated } from '../../shared/validation';
import type { ListNotificationsQuery, NotificationIdParams } from './dto/notification.dto';
import type { NotificationService } from './services/notification.service';

// Controller of the `notifications` module (MVC): reads the request already checked by validate() and the Viewer
// set by requireAuth, calls the service, writes the response. No rules here.
export class NotificationsController {
  constructor(private readonly service: NotificationService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.list(viewerOf(res), validated<ListNotificationsQuery>(res, 'query')));
  };

  markRead = async (_req: Request, res: Response): Promise<void> => {
    const { id } = validated<NotificationIdParams>(res, 'params');
    await this.service.markRead(viewerOf(res), id);
    res.status(204).end();
  };

  markAllRead = async (_req: Request, res: Response): Promise<void> => {
    await this.service.markAllRead(viewerOf(res));
    res.status(204).end();
  };
}

function viewerOf(res: Response): Viewer {
  return res.locals.viewer as Viewer;
}
