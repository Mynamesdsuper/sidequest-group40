import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Socket } from 'socket.io-client';
import { AuthService } from '../auth';
import { RealtimeService, SOCKET_FACTORY } from './realtime.service';

/** Records what the service does with the socket; `serverSends` plays an event coming from the server. */
class FakeSocket {
  auth: unknown = null;
  connected = false;
  private readonly handlers = new Map<string, Set<(p: unknown) => void>>();
  connect() {
    this.connected = true;
  }
  disconnect() {
    this.connected = false;
  }
  on(event: string, h: (p: unknown) => void) {
    this.handlers.set(event, (this.handlers.get(event) ?? new Set()).add(h));
  }
  off(event: string, h: (p: unknown) => void) {
    this.handlers.get(event)?.delete(h);
  }
  readonly emitted: unknown[][] = [];
  emit(...args: unknown[]) {
    this.emitted.push(args);
  }
  serverSends(event: string, payload: unknown) {
    this.handlers.get(event)?.forEach((h) => h(payload));
  }
}

function setup(initialToken: string | null) {
  const token = signal<string | null>(initialToken);
  const socket = new FakeSocket();
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: { token } },
      { provide: SOCKET_FACTORY, useValue: () => socket as unknown as Socket },
    ],
  });
  const service = TestBed.inject(RealtimeService);
  TestBed.tick(); // runs the effect
  return { service, socket, token };
}

describe('RealtimeService', () => {
  it('logged in: connects with the token in auth.token', () => {
    const { socket } = setup('token-alice');
    expect(socket.connected).toBe(true);
    expect(socket.auth).toEqual({ token: 'token-alice' });
  });

  it('a guest does not connect', () => {
    const { socket } = setup(null);
    expect(socket.connected).toBe(false);
  });

  it('follows the session: disconnects on logout, reconnects with the new token on login', () => {
    const { socket, token } = setup('token-alice');
    token.set(null);
    TestBed.tick();
    expect(socket.connected).toBe(false);
    token.set('token-bob');
    TestBed.tick();
    expect(socket.connected).toBe(true);
    expect(socket.auth).toEqual({ token: 'token-bob' });
  });

  it('on() delivers the payloads of that event, until unsubscribed', () => {
    const { service, socket } = setup('token-alice');
    const received: unknown[] = [];
    const sub = service.on('notification:new').subscribe((p) => received.push(p));
    socket.serverSends('notification:new', { id: 'n-1' });
    socket.serverSends('other:event', { id: 'x' });
    sub.unsubscribe();
    socket.serverSends('notification:new', { id: 'n-2' });
    expect(received).toEqual([{ id: 'n-1' }]);
  });
});
