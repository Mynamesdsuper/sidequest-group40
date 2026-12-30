import type { Clock } from '../../../shared/clock';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/errors';
import type { EventBus } from '../../../shared/events';
import type { AccessSource, MissionAccessPort, Viewer } from '../../../shared/ports';
import type { UserSummary } from '../../users';
import { toAccessEntryDto, type AccessEntryDto } from '../dto/mission.dto';
import type { Mission } from '../models';
import type { MissionRepository } from './mission.repository';

export interface MissionAccessServiceDeps {
  missions: MissionRepository;
  events: Pick<EventBus, 'publish'>;
  clock: Clock;
  /** MissionService.requireAuthor: 404 if the viewer cannot see the mission, 403 if not its author. */
  requireAuthor: (viewer: Viewer, missionId: string) => Promise<Mission>;
  /** MissionService.canView: the A-16 rule, the same as GET /missions/{id}. */
  canView: (viewer: Viewer | null, missionId: string) => Promise<boolean>;
  /** users.findByNickname and users.getSummaries, through the public API of `users`. */
  findUser: (nickname: string) => Promise<UserSummary | null>;
  summaries: (ids: string[]) => Promise<Map<string, UserSummary>>;
}

/**
 * The allow-list of RESTRICTED missions (R07, A-16, MA1). It is also MissionAccessPort (Strategy + Dependency
 * Injection): `invitations` (R08) grants and revokes INVITE access through getPort('missionAccess'), and the author
 * manages MANUAL access through the REST endpoints. Both ways end in grant() and revoke(), the only methods that
 * write MissionAccesses, so the events are published in one place.
 */
export class MissionAccessService implements MissionAccessPort {
  constructor(private readonly d: MissionAccessServiceDeps) {}

  // --- MissionAccessPort ------------------------------------------------------------------------------------

  canView = (viewer: Viewer | null, missionId: string): Promise<boolean> => this.d.canView(viewer, missionId);

  /** Idempotent: granting twice changes nothing and publishes nothing the second time. 404 if no such mission. */
  grant = async (missionId: string, userId: string, source: AccessSource): Promise<void> => {
    await this.addGrant(missionId, userId, source);
  };

  /** Idempotent, and only the row of that source (MA1): revoking an invitation keeps a MANUAL grant. */
  revoke = async (missionId: string, userId: string, source: AccessSource): Promise<void> => {
    if (await this.d.missions.removeGrant(missionId, userId, source))
      await this.d.events.publish('mission.access.revoked', { missionId, userId, source });
  };

  // --- REST, author only -----------------------------------------------------------------------------------

  async list(viewer: Viewer, missionId: string): Promise<AccessEntryDto[]> {
    await this.d.requireAuthor(viewer, missionId);
    const rows = await this.d.missions.listAccess(missionId);
    const users = await this.d.summaries([...new Set(rows.map((r) => r.userId))]);
    // A user deleted in the meantime has no summary: left out rather than shown as an empty row.
    return rows.flatMap((r) => {
      const user = users.get(r.userId);
      return user ? [toAccessEntryDto(r, user)] : [];
    });
  }

  /** MANUAL grant by nickname. Only for a RESTRICTED mission: on a PUBLIC one it would change nothing. */
  async grantManual(viewer: Viewer, missionId: string, nickname: string): Promise<AccessEntryDto> {
    const mission = await this.d.requireAuthor(viewer, missionId);
    if (mission.visibility !== 'RESTRICTED')
      throw new ConflictError('Only a RESTRICTED mission has an allow-list', 'MISSION_NOT_RESTRICTED');
    const user = await this.d.findUser(nickname);
    if (!user) throw new NotFoundError('User not found');
    if (user.id === mission.authorId)
      throw new ValidationError('The request is not valid', {
        fields: { 'body.nickname': 'is the author, who always sees the mission' },
      });
    const grantedAt = await this.addGrant(missionId, user.id, 'MANUAL');
    if (!grantedAt) throw new ConflictError('This user already has access', 'ALREADY_GRANTED');
    return { user, source: 'MANUAL', grantedAt: grantedAt.toISOString() };
  }

  /** Removes the MANUAL grant only; an INVITE grant stays (MA1). 404 if there is no MANUAL grant. */
  async revokeManual(viewer: Viewer, missionId: string, userId: string): Promise<void> {
    await this.d.requireAuthor(viewer, missionId);
    if (!(await this.d.missions.removeGrant(missionId, userId, 'MANUAL')))
      throw new NotFoundError('Access not found');
    await this.d.events.publish('mission.access.revoked', { missionId, userId, source: 'MANUAL' });
  }

  /** The time of the new grant, or null if the row was already there. The event only for a new row. */
  private async addGrant(missionId: string, userId: string, source: AccessSource): Promise<Date | null> {
    if (!(await this.d.missions.exists(missionId))) throw new NotFoundError('Mission not found');
    const grantedAt = this.d.clock.now();
    if (!(await this.d.missions.addGrant(missionId, userId, source, grantedAt))) return null;
    await this.d.events.publish('mission.access.granted', { missionId, userId, source });
    return grantedAt;
  }
}
