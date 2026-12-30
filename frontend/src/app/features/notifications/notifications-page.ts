import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { EmptyState, PageHeader } from '../../shared/ui';
import { describe } from './notification-text';
import type { AppNotification } from './notifications.api';
import { NotificationsStore } from './notifications.store';

/** /notifications: the newest notifications, unread ones highlighted; a click marks it read and opens its page. */
@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, EmptyState, PageHeader],
  template: `
    <app-page-header title="Notifications" [subtitle]="store.unreadCount() + ' unread'">
      <button type="button" class="btn" [disabled]="store.unreadCount() === 0" (click)="store.markAllRead()">
        Mark all as read
      </button>
    </app-page-header>

    @if (store.items().length === 0) {
      <app-empty-state
        title="No notifications yet"
        message="You will see here what happens to your missions."
      />
    } @else {
      <ul class="list" role="list">
        @for (n of store.items(); track n.id) {
          <li>
            <button type="button" class="item" [class.unread]="!n.readAt" (click)="open(n)">
              <span>{{ text(n) }}</span>
              <time class="text-muted" [attr.datetime]="n.createdAt">{{ n.createdAt | date: 'medium' }}</time>
              @if (!n.readAt) {
                <span class="visually-hidden">(unread)</span>
              }
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .list {
      display: grid;
      gap: var(--space-2);
      padding: 0;
      margin: 0;
      list-style: none;
    }
    .item {
      display: grid;
      gap: var(--space-1);
      inline-size: 100%;
      padding: var(--space-3) var(--space-4);
      text-align: start;
      color: var(--color-text);
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      cursor: pointer;
    }
    .item.unread {
      font-weight: 600;
      border-inline-start: 4px solid var(--color-primary);
    }
  `,
})
export class NotificationsPage {
  protected readonly store = inject(NotificationsStore);
  private readonly router = inject(Router);

  protected text(n: AppNotification): string {
    return describe(n).text;
  }

  protected open(n: AppNotification): void {
    this.store.markRead(n);
    void this.router.navigateByUrl(describe(n).link);
  }
}
