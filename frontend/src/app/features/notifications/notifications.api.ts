import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/api';

/** The 11 types of docs/api/realtime-events.md §4 (backend `NotificationType`). */
export type NotificationType =
  | 'mission.accepted'
  | 'participation.status.changed'
  | 'proof.reviewed'
  | 'invitation.received'
  | 'invitation.responded'
  | 'invitation.revoked'
  | 'waitlist.offered'
  | 'waitlist.offer.expired'
  | 'team.invitation.received'
  | 'team.member.joined'
  | 'team.member.left';

/** One item of GET /me/notifications, and the payload of the socket event `notification:new`. */
export interface AppNotification {
  id: string;
  type: NotificationType;
  /** Depends on the type (realtime-events.md §4): only IDs and small facts. */
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

/** GET /me/notifications: one page, plus the unread ones of all pages. */
export interface NotificationPage {
  items: AppNotification[];
  page: number;
  pageSize: number;
  total: number;
  unreadCount: number;
}

/** REST calls of the notifications (module `notifications` of the backend, R06A). */
@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly http = inject(HttpClient);

  list(options: { unread?: boolean; page?: number; pageSize?: number } = {}): Observable<NotificationPage> {
    let params = new HttpParams();
    if (options.unread) params = params.set('unread', 'true');
    if (options.page) params = params.set('page', options.page);
    if (options.pageSize) params = params.set('pageSize', options.pageSize);
    return this.http.get<NotificationPage>(apiUrl('me/notifications'), { params });
  }

  markRead(id: string): Observable<void> {
    return this.http.post<void>(apiUrl(`me/notifications/${id}/read`), {});
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(apiUrl(`me/notifications/read-all`), {});
  }
}
