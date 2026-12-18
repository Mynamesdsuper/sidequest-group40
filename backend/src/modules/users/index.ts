import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import { router } from './users.routes';
import * as models from './models';
import { UserRepository, type AuthState, type AuthUser, type NewAccount } from './services/user.repository';

// Public API of the `users` module (owner P1, R01). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).
// TODO(R01, P1): getPublicProfile, findByNickname, getSummaries (module-contracts.md).

function register(ctx: ModuleContext): void {
  ctx.router.use(router);
}

export const definition: ModuleDefinition = { name: 'users', register, models };

// --- Account functions used only by the `auth` module (R01) ---------------------------------------------
// Added by a contract-change on docs/design/module-contracts.md (pending approval): the frozen public API
// had no way for `auth` to create an account, check a password or read and increment tokenVersion.
const repository = new UserRepository();

export const createAccount = (input: NewAccount): Promise<AuthUser> => repository.createAccount(input);
export const findAuthByEmail = (email: string) => repository.findAuthByEmail(email);
export const getAuthState = (id: string): Promise<AuthState | null> => repository.getAuthState(id);
export const incrementTokenVersion = (id: string): Promise<void> => repository.incrementTokenVersion(id);

export { NICKNAME_PATTERN } from './models';
export type { UserRole, UserStatus } from './models';
export type { AuthCredentials, AuthState, AuthUser, NewAccount } from './services/user.repository';
