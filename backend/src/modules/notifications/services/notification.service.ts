import type { Clock } from '../../../shared/clock';
import { NotFoundError } from '../../../shared/errors';
import { toLimitOffset, toPage } from '../../../shared/http/pagination';
import type { Viewer } from '../../../shared/ports';
import {
  toNotificationDto,
  type ListNotificationsQuery,
  type NotificationPageDto,
} from '../dto/notification.dto';
import type { NotificationRepository } from './notification.repository';

// Service of the `notifications` module: the rules of the REST routes. Every method works only on the
// viewer's own notifications; another user's notification answers 404, as if it did not exist (A-16).
export class NotificationService {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly clock: Clock,
  ) {}

  async list(viewer: Viewer, query: ListNotificationsQuery): Promise<NotificationPageDto> {
    const { limit, offset } = toLimitOffset(query.page, query.pageSize);
    const [{ rows, count }, unreadCount] = await Promise.all([
      this.notifications.list(viewer.id, query.unread ?? false, limit, offset),
      this.notifications.countUnread(viewer.id),
    ]);
    return { ...toPage(rows.map(toNotificationDto), count, query.page, query.pageSize), unreadCount };
  }

  async markRead(viewer: Viewer, id: string): Promise<void> {
    const found = await this.notifications.markRead(viewer.id, id, this.clock.now());
    if (!found) throw new NotFoundError('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  async markAllRead(viewer: Viewer): Promise<void> {
    await this.notifications.markAllRead(viewer.id, this.clock.now());
  }
}
