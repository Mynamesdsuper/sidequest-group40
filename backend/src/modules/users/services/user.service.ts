import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors';
import type { EventBus, SessionRevocationReason } from '../../../shared/events';
import { toLimitOffset, toPage, type Page } from '../../../shared/http/pagination';
import type { Viewer } from '../../../shared/ports';
import type { ProfilePolicy } from '../domain/profile-policy';
import {
  toAdminUserDto,
  toPrivateProfileDto,
  toPublicProfileDto,
  toUserSummary,
  type AdminUserDto,
  type ListUsersQuery,
  type PrivateProfileDto,
  type PublicProfileDto,
  type UpdateMeBody,
  type UserSummary,
} from '../dto/user.dto';
import type { User, UserRole, UserStatus } from '../models';
import type { UserRepository } from './user.repository';

/**
 * Where the total points of a user come from (A-03, A-12: the sum of their PointsLedger entries). The ledger
 * belongs to `participations` (P2, R05), so `users` receives the source from outside (Strategy + Dependency
 * Injection). Until R05 provides it, the default strategy answers 0 for everybody.
 */
export interface PointsReader {
  totalsFor(userIds: string[]): Promise<Map<string, number>>;
}

export const noPointsYet: PointsReader = {
  totalsFor: async (userIds) => new Map(userIds.map((id) => [id, 0])),
};

/** Own profile, public profile and admin functions (R01, A-03, A-04). */
export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly profilePolicy: ProfilePolicy,
    private readonly events: Pick<EventBus, 'publish'>,
    private readonly points: PointsReader = noPointsYet,
  ) {}

  // --- Sessions (A-02, contract-change #98). tokenVersion grows only through these three paths: logout,
  // password change and suspension (setStatus below). After each successful write the service publishes
  // user.sessions.revoked (Observer): notifications disconnects the sockets, missions reacts to SUSPENDED. ---

  /** Logout: every token of the user stops working. */
  async revokeSessions(id: string): Promise<void> {
    if (await this.users.incrementTokenVersion(id)) await this.sessionsRevoked(id, 'LOGOUT');
  }

  /** Password change: the new hash and tokenVersion + 1 are written in one UPDATE. */
  async changePasswordHash(id: string, passwordHash: string): Promise<void> {
    if (await this.users.updatePasswordHash(id, passwordHash))
      await this.sessionsRevoked(id, 'PASSWORD_CHANGED');
  }

  // --- Own profile (/me): the user id always comes from the Viewer, never from the request ----------------

  async getMe(viewer: Viewer): Promise<PrivateProfileDto> {
    const user = await this.existing(viewer.id);
    return toPrivateProfileDto(user, await this.pointsOf(user.id));
  }

  async updateMe(viewer: Viewer, input: UpdateMeBody): Promise<PrivateProfileDto> {
    const result = this.profilePolicy.check(input);
    if (!result.ok) throw new ValidationError('The request is not valid', { fields: result.fields });
    const user = await this.users.updateProfile(viewer.id, result.update);
    if (!user) throw new NotFoundError('User not found');
    return toPrivateProfileDto(user, await this.pointsOf(user.id));
  }

  // --- Public profile (A-03) --------------------------------------------------------------------------------

  /** Email and full name only for the user themself and for admins; everybody else gets the public fields. */
  async getProfile(id: string, viewer: Viewer | null): Promise<PublicProfileDto> {
    const user = await this.existing(id);
    const withPrivateFields = viewer !== null && (viewer.id === user.id || viewer.role === 'ADMIN');
    return toPublicProfileDto(user, await this.pointsOf(user.id), withPrivateFields);
  }

  async findByNickname(nickname: string): Promise<UserSummary | null> {
    const user = await this.users.findByNicknameCi(nickname);
    return user ? toUserSummary(user) : null;
  }

  /** Unknown ids are simply missing from the map (the caller decides how to show them). */
  async getSummaries(ids: string[]): Promise<Map<string, UserSummary>> {
    const unique = [...new Set(ids)];
    const users = await this.users.findByIds(unique);
    return new Map(users.map((u) => [u.id, toUserSummary(u)]));
  }

  // --- Admin functions (A-04). The routes already require the ADMIN role; the service checks it again, so the
  // rule also holds when another module or a future route calls these methods. ----------------------------

  async list(viewer: Viewer, query: ListUsersQuery): Promise<Page<AdminUserDto>> {
    this.assertAdmin(viewer);
    const { limit, offset } = toLimitOffset(query.page, query.pageSize);
    const { rows, count } = await this.users.list({ q: query.q, status: query.status, limit, offset });
    return toPage(rows.map(toAdminUserDto), count, query.page, query.pageSize);
  }

  /** Suspension logs the user out everywhere (tokenVersion + 1 in the repository, A-02). */
  async setStatus(viewer: Viewer, id: string, status: UserStatus): Promise<AdminUserDto> {
    this.assertAdmin(viewer);
    this.assertNotSelf(viewer, id);
    const result = await this.users.setStatus(id, status);
    if (!result) throw new NotFoundError('User not found');
    // Only a real ACTIVE -> SUSPENDED change revokes the sessions; missions closes the user's PUBLISHED
    // missions on this event (A-04, R02).
    if (result.sessionsRevoked) await this.sessionsRevoked(id, 'SUSPENDED');
    return toAdminUserDto(result.user);
  }

  /**
   * Promote or demote. No new token is needed: the authenticator reads the role from the database on every
   * request, so the change works from the next request on.
   */
  async setRole(viewer: Viewer, id: string, role: UserRole): Promise<AdminUserDto> {
    this.assertAdmin(viewer);
    this.assertNotSelf(viewer, id);
    const user = await this.users.setRole(id, role);
    if (!user) throw new NotFoundError('User not found');
    return toAdminUserDto(user);
  }

  // --- Helpers ----------------------------------------------------------------------------------------------

  private sessionsRevoked(userId: string, reason: SessionRevocationReason): Promise<void> {
    return this.events.publish('user.sessions.revoked', { userId, reason });
  }

  private async existing(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('User not found');
    return user;
  }

  private async pointsOf(id: string): Promise<number> {
    return (await this.points.totalsFor([id])).get(id) ?? 0;
  }

  private assertAdmin(viewer: Viewer): void {
    if (viewer.role !== 'ADMIN') throw new ForbiddenError('Only admins can do this');
  }

  /** An admin never suspends or demotes themself (A-04): the platform cannot be left without an admin by mistake. */
  private assertNotSelf(viewer: Viewer, targetId: string): void {
    if (viewer.id === targetId)
      throw new ConflictError('Admins cannot change their own status or role', 'CANNOT_CHANGE_SELF');
  }
}
