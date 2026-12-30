import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth';
import { NotificationBell } from './notification-bell';
import { NotificationsStore } from './notifications.store';

function render(loggedIn: boolean, unread: number) {
  const unreadCount = signal(unread);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { isAuthenticated: signal(loggedIn) } },
      { provide: NotificationsStore, useValue: { unreadCount } },
    ],
  });
  const fixture = TestBed.createComponent(NotificationBell);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { el, fixture, unreadCount };
}

describe('NotificationBell', () => {
  it('a guest sees no bell', () => {
    expect(render(false, 0).el.querySelector('a')).toBeNull();
  });

  it('no unread: the bell links to /notifications, without the red dot', () => {
    const link = render(true, 0).el.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/notifications');
    expect(link.getAttribute('aria-label')).toBe('Notifications');
    expect(link.querySelector('.badge')).toBeNull();
  });

  it('shows the number, then "9+" above nine, and updates live', () => {
    const { el, fixture, unreadCount } = render(true, 3);
    expect(el.querySelector('.badge')?.textContent?.trim()).toBe('3');
    expect(el.querySelector('a')?.getAttribute('aria-label')).toBe('Notifications, 3 unread');
    unreadCount.set(12);
    fixture.detectChanges();
    expect(el.querySelector('.badge')?.textContent?.trim()).toBe('9+');
  });
});
