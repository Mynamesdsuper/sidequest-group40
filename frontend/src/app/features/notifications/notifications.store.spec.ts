import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { AuthService } from '../../core/auth';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { type AppNotification, NotificationsApi } from './notifications.api';
import { NotificationsStore } from './notifications.store';

const n = (id: string, readAt: string | null = null): AppNotification => ({
  id,
  type: 'proof.reviewed',
  payload: {},
  readAt,
  createdAt: '2026-12-26T10:00:00.000Z',
});

function setup() {
  const token = signal<string | null>('token-bob');
  const pushes = new Subject<AppNotification>();
  const calls: string[] = [];
  const api = {
    list: () =>
      of({
        items: [n('2'), n('1', '2026-12-26T09:00:00.000Z')],
        page: 1,
        pageSize: 20,
        total: 2,
        unreadCount: 1,
      }),
    markRead: (id: string) => {
      calls.push(`read ${id}`);
      return of(undefined);
    },
    markAllRead: () => {
      calls.push('read-all');
      return of(undefined);
    },
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: { token } },
      { provide: RealtimeService, useValue: { on: () => pushes } },
      { provide: NotificationsApi, useValue: api },
    ],
  });
  const store = TestBed.inject(NotificationsStore);
  TestBed.tick(); // runs the effect: loads the first page
  return { store, token, pushes, calls };
}

describe('NotificationsStore', () => {
  it('loads the first page at login, empties everything at logout', () => {
    const { store, token } = setup();
    expect(store.items().map((x) => x.id)).toEqual(['2', '1']);
    expect(store.unreadCount()).toBe(1);
    token.set(null);
    TestBed.tick();
    expect(store.items()).toEqual([]);
    expect(store.unreadCount()).toBe(0);
  });

  it('notification:new: goes on top and adds one to the unread count', () => {
    const { store, pushes } = setup();
    pushes.next(n('3'));
    expect(store.items().map((x) => x.id)).toEqual(['3', '2', '1']);
    expect(store.unreadCount()).toBe(2);
  });

  it('markRead: calls the server, sets readAt and removes one from the count', () => {
    const { store, calls } = setup();
    store.markRead(store.items()[0]);
    expect(calls).toEqual(['read 2']);
    expect(store.items()[0].readAt).not.toBeNull();
    expect(store.unreadCount()).toBe(0);
  });

  it('markRead on an already read one: no call, nothing changes', () => {
    const { store, calls } = setup();
    store.markRead(store.items()[1]);
    expect(calls).toEqual([]);
    expect(store.unreadCount()).toBe(1);
  });

  it('markAllRead: every item read, count 0', () => {
    const { store, calls } = setup();
    store.markAllRead();
    expect(calls).toEqual(['read-all']);
    expect(store.items().every((x) => x.readAt !== null)).toBe(true);
    expect(store.unreadCount()).toBe(0);
  });
});
