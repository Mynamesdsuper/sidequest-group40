import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, map } from 'rxjs';
import { SKIP_ERROR_TOAST, apiUrl } from '../api';

/** The logged-in user, as returned by register and login (backend `SessionUserDto`). */
export interface CurrentUser {
  id: string;
  email: string;
  nickname: string;
  role: 'USER' | 'ADMIN';
  avatarUrl: string | null;
}

/** Response of POST /auth/register and /auth/login. */
export interface Session {
  user: CurrentUser;
  token: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  nickname: string;
}

/** Key of the session in localStorage (the token survives a reload, as decided in A-02). */
export const SESSION_STORAGE_KEY = 'sidequest.session';

/**
 * Session state of the client (R01). The JWT and the user are kept in signals and in localStorage, so the
 * session survives a reload. The role here only decides which menus and pages to show: the backend checks
 * the role from its database on every request.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<CurrentUser | null>(null);
  readonly token = signal<string | null>(null);
  readonly isAuthenticated = computed(() => this.token() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'ADMIN');

  constructor() {
    this.restore();
  }

  /** The form shows the errors next to the fields, so no toast (SKIP_ERROR_TOAST). */
  register(input: Registration): Observable<CurrentUser> {
    return this.http
      .post<Session>(apiUrl('auth/register'), input, { context: formContext() })
      .pipe(map((s) => this.start(s)));
  }

  login(input: Credentials): Observable<CurrentUser> {
    return this.http
      .post<Session>(apiUrl('auth/login'), input, { context: formContext() })
      .pipe(map((s) => this.start(s)));
  }

  /**
   * Real logout (A-02): the backend increments tokenVersion, so this token stops working everywhere. The local
   * session is cleared even if the request fails (for example the token had already expired).
   */
  logout(): Observable<void> {
    return this.http
      .post<void>(apiUrl('auth/logout'), null, { context: new HttpContext().set(SKIP_ERROR_TOAST, true) })
      .pipe(finalize(() => this.clear()));
  }

  /** Forgets the session locally (after a 401, a password change or a logout). */
  clear(): void {
    this.token.set(null);
    this.currentUser.set(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  /** After the profile is edited (new nickname or avatar), so the rest of the UI shows the new values. */
  updateCurrentUser(changes: Partial<Omit<CurrentUser, 'id'>>): void {
    const user = this.currentUser();
    const token = this.token();
    if (!user || !token) return;
    this.save({ user: { ...user, ...changes }, token });
  }

  private start(session: Session): CurrentUser {
    this.save(session);
    return session.user;
  }

  private save(session: Session): void {
    this.token.set(session.token);
    this.currentUser.set(session.user);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  /** A broken or old value in localStorage is simply dropped. */
  private restore(): void {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    try {
      const session = JSON.parse(raw) as Partial<Session>;
      if (typeof session.token === 'string' && session.user?.id) {
        this.token.set(session.token);
        this.currentUser.set(session.user);
        return;
      }
    } catch {
      // fall through
    }
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function formContext(): HttpContext {
  return new HttpContext().set(SKIP_ERROR_TOAST, true);
}
