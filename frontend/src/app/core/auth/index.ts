// Client session (owner P1, R01).
export {
  AuthService,
  SESSION_STORAGE_KEY,
  type CurrentUser,
  type Credentials,
  type Registration,
  type Session,
} from './auth.service';
export { authInterceptor } from './auth.interceptor';
export { adminGuard, authGuard } from './auth.guards';
export { fieldErrors, safeReturnUrl } from './form-errors';
