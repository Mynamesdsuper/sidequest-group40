import { Injectable, InjectionToken, effect, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { io, type Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth';

/** Builds the socket; tests replace it with a fake (Dependency Injection). */
export const SOCKET_FACTORY = new InjectionToken<() => Socket>('SOCKET_FACTORY', {
  providedIn: 'root',
  // autoConnect false: the socket connects only when there is a token (see the constructor).
  factory: () => () => io(environment.socketUrl, { autoConnect: false }),
});

/**
 * Socket.IO connection to the backend; the JWT goes in `auth.token` of the handshake (realtime-events.md §2).
 * It follows the session by itself: connected while the user is logged in, disconnected after the logout.
 * One socket for the whole app: every on() listens on it, also across a logout and a new login.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthService);
  private readonly socket = inject(SOCKET_FACTORY)();

  constructor() {
    // Runs now and again every time the token changes (login, logout, a 401 that clears the session).
    effect(() => {
      const token = this.auth.token();
      if (token) this.connect(token);
      else this.disconnect();
    });
  }

  /** (Re)connects with this token: after a new login the old connection is closed first. */
  connect(token: string): void {
    this.socket.disconnect();
    this.socket.auth = { token };
    this.socket.connect();
  }

  disconnect(): void {
    this.socket.disconnect();
  }

  /** Stream of the payloads of one server event; unsubscribing removes the listener. */
  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      const handler = (payload: T) => subscriber.next(payload);
      this.socket.on(event, handler);
      return () => this.socket.off(event, handler);
    });
  }

  emit(event: string, payload?: unknown): void {
    this.socket.emit(event, payload);
  }
}
