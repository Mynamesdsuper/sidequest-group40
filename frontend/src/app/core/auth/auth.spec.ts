import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { apiUrl } from '../api';
import { adminGuard, authGuard } from './auth.guards';
import { authInterceptor } from './auth.interceptor';
import { AuthService, SESSION_STORAGE_KEY, type Session } from './auth.service';
import { fieldErrors, safeReturnUrl } from './form-errors';

const alice: Session = {
  user: { id: 'u-1', email: 'alice@sidequest.test', nickname: 'alice', role: 'USER', avatarUrl: null },
  token: 'token-alice',
};
const admin: Session = {
  user: { ...alice.user, id: 'u-0', role: 'ADMIN', nickname: 'admin' },
  token: 'token-admin',
};

function setup(stored?: Session | string): {
  auth: AuthService;
  http: HttpClient;
  backend: HttpTestingController;
} {
  localStorage.clear();
  if (stored)
    localStorage.setItem(SESSION_STORAGE_KEY, typeof stored === 'string' ? stored : JSON.stringify(stored));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'auth/login', children: [] }]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    auth: TestBed.inject(AuthService),
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
  };
}

afterEach(() => localStorage.clear());

describe('AuthService', () => {
  it('login keeps the token and the user in memory and in localStorage', () => {
    const { auth, backend } = setup();
    auth.login({ email: 'alice@sidequest.test', password: 'Password123!' }).subscribe();
    backend.expectOne(apiUrl('auth/login')).flush(alice);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.currentUser()?.nickname).toBe('alice');
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!)).toEqual(alice);
  });

  it('restores the session after a reload; isAdmin follows the role', () => {
    expect(setup(admin).auth.isAdmin()).toBe(true);
  });

  it('drops a broken value in localStorage', () => {
    const { auth } = setup('{not json');
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('logout calls the backend with the token, then clears the session', () => {
    const { auth, backend } = setup(alice);
    auth.logout().subscribe();
    const req = backend.expectOne(apiUrl('auth/logout'));
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-alice');
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('logout clears the session even if the backend answers 401', () => {
    const { auth, backend } = setup(alice);
    auth.logout().subscribe({ error: () => undefined });
    backend.expectOne(apiUrl('auth/logout')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('updateCurrentUser changes the stored user', () => {
    const { auth } = setup(alice);
    auth.updateCurrentUser({ nickname: 'alice_2' });
    expect(auth.currentUser()?.nickname).toBe('alice_2');
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!).user.nickname).toBe('alice_2');
  });
});

describe('authInterceptor', () => {
  it('adds the token only to requests to our API', () => {
    const { http, backend } = setup(alice);
    http.get(apiUrl('me')).subscribe();
    http.get('https://tile.openstreetmap.org/1/1/1.png').subscribe();
    expect(backend.expectOne(apiUrl('me')).request.headers.get('Authorization')).toBe('Bearer token-alice');
    expect(
      backend.expectOne('https://tile.openstreetmap.org/1/1/1.png').request.headers.has('Authorization'),
    ).toBe(false);
  });

  it('on 401 clears the session and goes to the login page with the returnUrl', () => {
    const { auth, http, backend } = setup(alice);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let status = 0;
    http.get(apiUrl('me')).subscribe({ error: (e: HttpErrorResponse) => (status = e.status) });
    backend.expectOne(apiUrl('me')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { returnUrl: '/' } });
  });

  it('keeps the session on other errors (403)', () => {
    const { auth, http, backend } = setup(alice);
    http.get(apiUrl('users')).subscribe({ error: () => undefined });
    backend.expectOne(apiUrl('users')).flush(null, { status: 403, statusText: 'Forbidden' });
    expect(auth.isAuthenticated()).toBe(true);
  });
});

describe('guards', () => {
  const run = (guard: typeof authGuard, url = '/profile') =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

  it('authGuard sends a guest to the login page with the returnUrl', () => {
    setup();
    const result = run(authGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/auth/login?returnUrl=%2Fprofile');
  });

  it('authGuard lets a logged-in user in', () => {
    setup(alice);
    expect(run(authGuard)).toBe(true);
  });

  it('adminGuard lets only admins in; a USER goes home', () => {
    setup(alice);
    expect(TestBed.inject(Router).serializeUrl(run(adminGuard) as UrlTree)).toBe('/');
    TestBed.resetTestingModule();
    setup(admin);
    expect(run(adminGuard)).toBe(true);
  });
});

describe('form helpers', () => {
  it('fieldErrors maps "body.x" to the control name and keeps the code', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'The request is not valid',
          details: { fields: { 'body.nickname': 'bad' } },
        },
      },
    });
    expect(fieldErrors(err)).toEqual({
      fields: { nickname: 'bad' },
      code: 'VALIDATION_ERROR',
      message: 'The request is not valid',
    });
  });

  it.each([
    [undefined, '/'],
    ['/profile', '/profile'],
    ['/missions/1?tab=a', '/missions/1?tab=a'],
    ['https://evil.test', '/'],
    ['//evil.test', '/'],
    ['/\\evil.test', '/'],
    ['/auth/login', '/'],
  ])('safeReturnUrl(%s) = %s', (input, expected) => {
    expect(safeReturnUrl(input)).toBe(expected);
  });
});
