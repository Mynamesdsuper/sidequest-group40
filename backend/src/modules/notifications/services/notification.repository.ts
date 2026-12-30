import type { NotificationType } from '../../../shared/ports';
import { Notification } from '../models';

// Repository pattern: the only place of the `notifications` module that reads and writes the Notifications table.
// Every query filters by userId, so a user can never read or change another user's notifications.
export class NotificationRepository {
  async create(userId: string, type: NotificationType, payload: object): Promise<Notification> {
    return Notification.create({ userId, type, payload });
  }

  async list(
    userId: string,
    unreadOnly: boolean,
    limit: number,
    offset: number,
  ): Promise<{ rows: Notification[]; count: number }> {
    return Notification.findAndCountAll({
      where: unreadOnly ? { userId, readAt: null } : { userId },
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });
  }

  async countUnread(userId: string): Promise<number> {
    return Notification.count({ where: { userId, readAt: null } });
  }

  /** False when the notification does not exist or belongs to someone else: the service turns it into a 404. */
  async markRead(userId: string, id: string, now: Date): Promise<boolean> {
    // shortcut: marking an already-read notification again overwrites readAt; harmless for a bell, revisit if readAt is shown.
    const [changed] = await Notification.update({ readAt: now }, { where: { id, userId } });
    return changed > 0;
  }

  async markAllRead(userId: string, now: Date): Promise<void> {
    await Notification.update({ readAt: now }, { where: { userId, readAt: null } });
  }
}
