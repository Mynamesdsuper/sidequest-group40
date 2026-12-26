import { eventBus } from '../../shared/events';
import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import * as auth from '../auth';
import { ProfilePolicy } from './domain/profile-policy';
import type { PublicProfileDto, UserSummary } from './dto/user.dto';
import * as models from './models';
import { NICKNAME_PATTERN } from './models';
import { UserRepository, type AuthState, type AuthUser, type NewAccount } from './services/user.repository';
import { UserService } from './services/user.service';
import { UsersController } from './users.controller';
import { createUsersRouter } from './users.routes';

// Public API of the `users` module (owner P1, R01). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).

// The objects of the module, wired by hand (Dependency Injection): one repository, one service. The service
// receives the process-wide event bus (the same object as ctx.bus): it is built here, before register() runs,
// because `auth` calls the account functions below.
const repository = new UserRepository();
const service = new UserService(repository, new ProfilePolicy(NICKNAME_PATTERN), eventBus);

/**
 * `auth` imports this module, and this module needs the auth middleware: the import of '../auth' is circular.
 * That is safe because the middleware are read only here, when register() runs, after both files are loaded.
 */
function register(ctx: ModuleContext): void {
  const guards = {
    requireAuth: auth.requireAuth,
    optionalAuth: auth.optionalAuth,
    requireAdmin: auth.requireRole('ADMIN'),
  };
  ctx.router.use(createUsersRouter(new UsersController(service), guards));
}

export const definition: ModuleDefinition = { name: 'users', register, models };

// --- Public API frozen by S0-API (module-contracts.md, "users") ---------------------------------------------

/** Public profile (A-03): never the email or the full name. 404 NotFoundError if the user does not exist. */
export const getPublicProfile = (id: string): Promise<PublicProfileDto> => service.getProfile(id, null);
/** Case-insensitive, like the unique index on lower(nickname). */
export const findByNickname = (nickname: string): Promise<UserSummary | null> =>
  service.findByNickname(nickname);
/** Decision 3 of S0-API: nicknames for the lists of `invitations` and `teams`. Unknown ids are left out. */
export const getSummaries = (ids: string[]): Promise<Map<string, UserSummary>> => service.getSummaries(ids);

// --- Account functions used only by the `auth` module (R01) ---------------------------------------------
// Added by contract-change #83 on docs/design/module-contracts.md: the frozen public API had
// no way for `auth` to create an account, check or change a password, or read and increment tokenVersion.

export const createAccount = (input: NewAccount): Promise<AuthUser> => repository.createAccount(input);
export const findAuthByEmail = (email: string) => repository.findAuthByEmail(email);
export const getAuthState = (id: string): Promise<AuthState | null> => repository.getAuthState(id);
/** Logout: tokenVersion + 1, then the event user.sessions.revoked (reason LOGOUT). */
export const incrementTokenVersion = (id: string): Promise<void> => service.revokeSessions(id);
export const getPasswordHash = (id: string): Promise<string | null> => repository.getPasswordHash(id);
/** Also increments tokenVersion (every session is logged out, A-02), then user.sessions.revoked (PASSWORD_CHANGED). */
export const updatePasswordHash = (id: string, passwordHash: string): Promise<void> =>
  service.changePasswordHash(id, passwordHash);

export { NICKNAME_PATTERN } from './models';
export type { UserRole, UserStatus } from './models';
export type { PublicProfileDto, UserSummary } from './dto/user.dto';
export type { AuthCredentials, AuthState, AuthUser, NewAccount } from './services/user.repository';
