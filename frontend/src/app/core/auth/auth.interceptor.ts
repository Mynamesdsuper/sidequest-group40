import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../api';
import { AuthService } from './auth.service';

/**
 * Adds `Authorization: Bearer <jwt>` to requests sent to our API (never to other hosts, e.g. map tiles).
 * When the API answers 401 to a request that carried the token, the token is no longer valid (expired, logged
 * out on another device, password changed, account suspended): the session is cleared and the user goes to
 * the login page, which then brings them back to the page they were on.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  if (!token || !req.url.startsWith(API_BASE_URL)) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((err: unknown) => {
      // Only if the token that failed is still the current one (a newer login must not be undone).
      if (err instanceof HttpErrorResponse && err.status === 401 && auth.token() === token) {
        auth.clear();
        void router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => err);
    }),
  );
};
