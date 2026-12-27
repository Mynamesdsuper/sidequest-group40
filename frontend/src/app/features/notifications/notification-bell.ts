import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth';
import { NotificationsStore } from './notifications.store';

/**
 * The bell in the top bar (slot `topbar-actions` of the shell): a link to /notifications with the number of
 * unread ones. Hidden for guests. The number updates live, because it reads the shared NotificationsStore.
 */
@Component({
  selector: 'app-notification-bell',
  imports: [RouterLink],
  template: `
    @if (auth.isAuthenticated()) {
      <a class="bell" routerLink="/notifications" [attr.aria-label]="label()">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
          <path
            fill="currentColor"
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5-6.71V3.5a2 2 0 0 0-4 0v.79A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"
          />
        </svg>
        @if (badge()) {
          <span class="badge" aria-hidden="true">{{ badge() }}</span>
        }
      </a>
    }
  `,
  styles: `
    .bell {
      position: relative;
      display: inline-flex;
      padding: var(--space-2);
      color: var(--color-text);
      border-radius: var(--radius-md);
    }
    .bell:hover {
      background: var(--color-surface-2);
    }
    .badge {
      position: absolute;
      inset-block-start: 0;
      inset-inline-end: 0;
      min-inline-size: 1.25rem;
      padding-inline: var(--space-1);
      font-size: var(--font-size-sm);
      line-height: 1.25rem;
      text-align: center;
      color: var(--color-primary-contrast);
      background: var(--color-danger);
      border-radius: 999px;
    }
  `,
})
export class NotificationBell {
  protected readonly auth = inject(AuthService);
  private readonly store = inject(NotificationsStore);

  /** The text of the red dot: nothing with 0 unread, the number up to 9, then "9+". */
  protected readonly badge = computed(() => {
    const count = this.store.unreadCount();
    if (count === 0) return '';
    if (count > 9) return '9+';
    return String(count);
  });

  /** What a screen reader says, since the number on the dot is aria-hidden. */
  protected readonly label = computed(() => {
    const count = this.store.unreadCount();
    return count === 0 ? 'Notifications' : `Notifications, ${count} unread`;
  });
}
