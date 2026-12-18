import { UniqueConstraintError, col, fn, where } from 'sequelize';
import { ConflictError } from '../../../shared/errors';
import { User, type UserRole, type UserStatus } from '../models';

// Repository pattern: the only place of the `users` module that reads and writes the Users table for the
// account data. Callers get plain objects, never the Sequelize model, so the password hash cannot leak by
// mistake into a response.

/** The account fields the `auth` module needs to build a session. */
export interface AuthUser {
  id: string;
  email: string;
  nickname: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
}

/** An account with what login needs to check the password and build the token. */
export interface AuthCredentials extends AuthUser {
  passwordHash: string;
  tokenVersion: number;
}

/** What the authentication middleware checks on every request (A-02). */
export interface AuthState {
  id: string;
  role: UserRole;
  status: UserStatus;
  tokenVersion: number;
}

export interface NewAccount {
  email: string;
  nickname: string;
  passwordHash: string;
}

// Names of the unique indexes created by migration 202612181402-users-create-users.
const UNIQUE_INDEX_CODES: Record<string, { code: string; message: string }> = {
  Users_email_lower_unique: { code: 'EMAIL_TAKEN', message: 'This email is already registered' },
  Users_nickname_lower_unique: { code: 'NICKNAME_TAKEN', message: 'This nickname is already taken' },
};

export class UserRepository {
  /**
   * Inserts a new USER account. Uniqueness is left to the database (case-insensitive indexes, G4): checking
   * first and inserting later would let two simultaneous registrations with the same email both pass.
   */
  async createAccount(input: NewAccount): Promise<AuthUser> {
    try {
      return toAuthUser(await User.create(input));
    } catch (e) {
      if (e instanceof UniqueConstraintError) {
        const constraint = (e.parent as { constraint?: string } | undefined)?.constraint ?? '';
        const known = UNIQUE_INDEX_CODES[constraint];
        if (known) throw new ConflictError(known.message, known.code);
      }
      throw e;
    }
  }

  /**
   * The account with this email (case-insensitive), with its password hash and current tokenVersion: only for
   * the login check, which puts tokenVersion into the new token.
   */
  async findAuthByEmail(email: string): Promise<AuthCredentials | null> {
    const user = await User.findOne({ where: where(fn('lower', col('email')), email.toLowerCase()) });
    return user ? { ...toAuthUser(user), passwordHash: user.passwordHash, tokenVersion: user.tokenVersion } : null;
  }

  async getAuthState(id: string): Promise<AuthState | null> {
    const user = await User.findByPk(id, { attributes: ['id', 'role', 'status', 'tokenVersion'] });
    return user ? { id: user.id, role: user.role, status: user.status, tokenVersion: user.tokenVersion } : null;
  }

  /** tokenVersion + 1 in one UPDATE: every token issued before stops working (A-02). */
  async incrementTokenVersion(id: string): Promise<void> {
    await User.increment('tokenVersion', { by: 1, where: { id } });
  }
}

function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
  };
}
