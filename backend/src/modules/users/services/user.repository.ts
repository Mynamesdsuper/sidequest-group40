import { Op, UniqueConstraintError, col, fn, where, type WhereOptions } from 'sequelize';
import { ConflictError } from '../../../shared/errors';
import type { ProfileUpdate } from '../domain/profile-policy';
import { User, type UserRole, type UserStatus } from '../models';

export interface UserListFilter {
  q?: string;
  status?: UserStatus;
  limit: number;
  offset: number;
}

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
      throw toConflict(e);
    }
  }

  /**
   * The account with this email (case-insensitive), with its password hash and current tokenVersion: only for
   * the login check, which puts tokenVersion into the new token.
   */
  async findAuthByEmail(email: string): Promise<AuthCredentials | null> {
    const user = await User.findOne({ where: where(fn('lower', col('email')), email.toLowerCase()) });
    return user
      ? { ...toAuthUser(user), passwordHash: user.passwordHash, tokenVersion: user.tokenVersion }
      : null;
  }

  async getAuthState(id: string): Promise<AuthState | null> {
    const user = await User.findByPk(id, { attributes: ['id', 'role', 'status', 'tokenVersion'] });
    return user
      ? { id: user.id, role: user.role, status: user.status, tokenVersion: user.tokenVersion }
      : null;
  }

  /**
   * tokenVersion + 1 in one UPDATE: every token issued before stops working (A-02).
   * Returns false when no user has this id (nothing was revoked).
   */
  async incrementTokenVersion(id: string): Promise<boolean> {
    const [count] = await User.update({ tokenVersion: plusOne() }, { where: { id } });
    return count > 0;
  }

  // --- Profile and admin (R01, part 2) -----------------------------------------------------------------

  /** The Sequelize model is returned only inside the module: the service maps it to a DTO. */
  findById(id: string): Promise<User | null> {
    return User.findByPk(id);
  }

  findByNicknameCi(nickname: string): Promise<User | null> {
    return User.findOne({ where: where(fn('lower', col('nickname')), nickname.toLowerCase()) });
  }

  findByIds(ids: string[]): Promise<User[]> {
    return ids.length ? User.findAll({ where: { id: { [Op.in]: ids } } }) : Promise.resolve([]);
  }

  /** Same uniqueness rule as createAccount: a taken nickname is refused by the database index (G4). */
  async updateProfile(id: string, changes: ProfileUpdate): Promise<User | null> {
    const user = await User.findByPk(id);
    if (!user) return null;
    try {
      return await user.update(changes);
    } catch (e) {
      throw toConflict(e);
    }
  }

  /** Admin search: part of the nickname or of the email (ILIKE, A-24 style), optional status, newest first. */
  async list(filter: UserListFilter): Promise<{ rows: User[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (filter.q) {
      const pattern = `%${escapeLike(filter.q)}%`;
      conditions.push({
        [Op.or]: [{ nickname: { [Op.iLike]: pattern } }, { email: { [Op.iLike]: pattern } }],
      });
    }
    if (filter.status) conditions.push({ status: filter.status });
    return User.findAndCountAll({
      where: { [Op.and]: conditions },
      order: [
        ['createdAt', 'DESC'],
        ['nickname', 'ASC'],
      ],
      limit: filter.limit,
      offset: filter.offset,
    });
  }

  /**
   * Suspension also increments tokenVersion in the same UPDATE, so the user is logged out everywhere at
   * once (A-02, A-04). Reactivation does not: the user simply logs in again.
   *
   * The suspension is one conditional UPDATE (`… WHERE status <> 'SUSPENDED'`), not "read, check, write": if two
   * admins suspend the same user at the same moment, the database lets only one of them change the row, so only
   * that request reports `sessionsRevoked` and the event is published once.
   */
  async setStatus(id: string, status: UserStatus): Promise<{ user: User; sessionsRevoked: boolean } | null> {
    let sessionsRevoked = false;
    if (status === 'SUSPENDED') {
      const [count] = await User.update(
        { status, tokenVersion: plusOne() },
        { where: { id, status: { [Op.ne]: 'SUSPENDED' } } },
      );
      sessionsRevoked = count > 0;
    } else {
      await User.update({ status }, { where: { id } });
    }
    const user = await User.findByPk(id);
    return user ? { user, sessionsRevoked } : null;
  }

  async setRole(id: string, role: UserRole): Promise<User | null> {
    const user = await User.findByPk(id);
    return user ? user.update({ role }) : null;
  }

  async getPasswordHash(id: string): Promise<string | null> {
    const user = await User.findByPk(id, { attributes: ['id', 'passwordHash'] });
    return user?.passwordHash ?? null;
  }

  /**
   * New password hash and tokenVersion + 1 together: a password change logs out every session (A-02).
   * Returns false when no user has this id.
   */
  async updatePasswordHash(id: string, passwordHash: string): Promise<boolean> {
    const [count] = await User.update({ passwordHash, tokenVersion: plusOne() }, { where: { id } });
    return count > 0;
  }
}

/** "tokenVersion" = "tokenVersion" + 1, computed by PostgreSQL in the UPDATE (no read, no lost update). */
function plusOne(): number {
  return User.sequelize!.literal('"tokenVersion" + 1') as unknown as number;
}

/** The % and _ typed by the user are searched as plain characters, not as LIKE wildcards. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

function toConflict(e: unknown): unknown {
  if (e instanceof UniqueConstraintError) {
    const constraint = (e.parent as { constraint?: string } | undefined)?.constraint ?? '';
    const known = UNIQUE_INDEX_CODES[constraint];
    if (known) return new ConflictError(known.message, known.code);
  }
  return e;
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
