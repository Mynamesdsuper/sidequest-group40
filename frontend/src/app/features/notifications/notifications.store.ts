import { Injectable, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { type AppNotification, NotificationsApi } from './notifications.api';

/**
 * The notifications of the logged-in user, shared by the bell and the page: the newest page and the number of
 * unread ones. Loaded at login, emptied at logout, and kept up to date live by `notification:new`.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  private readonly api = inject(NotificationsApi);

  readonly items = signal<AppNotification[]>([]);
  readonly unreadCount = signal(0);

  constructor() {
    const auth = inject(AuthService);
    effect(() => {
      if (auth.token()) this.load();
      else this.clear();
    });
    inject(RealtimeService)
      .on<AppNotification>('notification:new')
      .subscribe((n) => this.received(n));
  }

  load(): void {
    this.api.list().subscribe((page) => {
      this.items.set(page.items);
      this.unreadCount.set(page.unreadCount);
    });
  }

  /** A notification pushed by the server: it goes on top and counts as unread. */
  received(notification: AppNotification): void {
    this.items.update((list) => [notification, ...list]);
    this.unreadCount.update((count) => count + 1);
  }

  /** Marks one as read on the server, then here; an already read one changes nothing. */
  markRead(notification: AppNotification): void {
    if (notification.readAt !== null) return;
    this.api.markRead(notification.id).subscribe(() => {
      this.items.update((list) =>
        list.map((n) => (notification.id === n.id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      this.unreadCount.update((count) => count - 1);
    });
  }

  markAllRead(): void {
    this.api.markAllRead().subscribe(() => {
      const now = new Date().toISOString();
      this.items.update((list) => list.map((n) => (n.readAt ? n : { ...n, readAt: now })));
      this.unreadCount.set(0);
    });
  }

  private clear(): void {
    this.items.set([]);
    this.unreadCount.set(0);
  }
}
