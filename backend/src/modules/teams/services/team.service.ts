import { UniqueConstraintError, type Transaction } from 'sequelize';
import type { Clock } from '../../../shared/clock';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors';
import type { DomainEventName, DomainEvents, EventBus } from '../../../shared/events';
import type { Viewer } from '../../../shared/ports';
import type { UserSummary } from '../../users';
import { TeamName } from '../domain/team-name';
import { TeamRoster } from '../domain/team-roster';
import { toTeamDto, type MemberRow, type MyTeamDto, type TeamDto } from '../dto/team.dto';
import type { Team } from '../models';
import type { TeamRepository } from './team.repository';

/** The two functions of the `users` public API that `teams` needs (decision 3 of S0-API). */
export interface UserDirectory {
  findByNickname(nickname: string): Promise<UserSummary | null>;
  getSummaries(ids: string[]): Promise<Map<string, UserSummary>>;
}

export type Events = Pick<EventBus, 'publish'>;

/** Events collected during a transaction and published only after the commit (Observer, A-21 rule). */
export class PendingEvents {
  private readonly list: { name: DomainEventName; payload: unknown }[] = [];

  add<E extends DomainEventName>(name: E, payload: DomainEvents[E]): void {
    this.list.push({ name, payload });
  }

  async publishTo(bus: Events): Promise<void> {
    for (const e of this.list) await bus.publish(e.name, e.payload as never);
  }
}

/** An active team, its active members, and the caller's place in it. */
export interface TeamContext {
  team: Team;
  members: MemberRow[];
  roster: TeamRoster;
}

/**
 * Who may do what on a team. Everything a non-member asks about a team is 404 (A-16: the team's existence is
 * not revealed); a member who is not the team admin gets 403 on admin actions.
 */
export async function loadTeamFor(
  teams: TeamRepository,
  viewer: Viewer,
  teamId: string,
  transaction?: Transaction,
): Promise<TeamContext> {
  const team = await teams.findActiveTeam(teamId, transaction);
  const members = team ? await teams.activeMembers(team.id, transaction) : [];
  const roster = new TeamRoster(members);
  if (!team || !roster.has(viewer.id)) throw new NotFoundError('Team not found');
  return { team, members, roster };
}

export function assertTeamAdmin(ctx: TeamContext, viewer: Viewer): void {
  if (!ctx.roster.isAdmin(viewer.id)) throw new ForbiddenError('Only the team admin can do this');
}

/** Teams and membership (R10, A-19): create, read, rename, leave, remove a member, transfer the admin role. */
export class TeamService {
  constructor(
    private readonly teams: TeamRepository,
    private readonly users: UserDirectory,
    private readonly clock: Clock,
    private readonly bus: Events,
  ) {}

  async create(viewer: Viewer, rawName: string): Promise<TeamDto> {
    const name = parseName(rawName);
    const team = await this.teams
      .transaction(async (t) => {
        const created = await this.teams.createTeam(name, viewer.id, t);
        await this.teams.addMember(created.id, viewer.id, 'TEAM_ADMIN', this.clock.now(), t);
        return created;
      })
      .catch(nameTaken);
    return this.detail(viewer, team.id);
  }

  async listMine(viewer: Viewer): Promise<MyTeamDto[]> {
    const memberships = await this.teams.membershipsOf(viewer.id);
    const counts = await this.teams.memberCounts(memberships.map((m) => m.team.id));
    return memberships.map(({ team, role }) => ({
      id: team.id,
      name: team.name,
      role,
      memberCount: counts.get(team.id) ?? 0,
    }));
  }

  async get(viewer: Viewer, teamId: string): Promise<TeamDto> {
    return this.detail(viewer, teamId);
  }

  async rename(viewer: Viewer, teamId: string, rawName: string): Promise<TeamDto> {
    const name = parseName(rawName);
    await this.teams
      .transaction(async (t) => {
        const ctx = await loadTeamFor(this.teams, viewer, teamId, t);
        assertTeamAdmin(ctx, viewer);
        await this.teams.rename(ctx.team, name, t);
      })
      .catch(nameTaken);
    return this.detail(viewer, teamId);
  }

  /** A-19: the admin hands over the role first; the last member leaving disbands the team. */
  async leave(viewer: Viewer, teamId: string): Promise<void> {
    const events = new PendingEvents();
    await this.teams.transaction(async (t) => {
      const ctx = await loadTeamFor(this.teams, viewer, teamId, t);
      const outcome = ctx.roster.leave(viewer.id);
      const now = this.clock.now();
      await this.teams.endMembership(teamId, viewer.id, now, t);
      if (outcome === 'DISBANDED') await this.teams.disband(ctx.team, now, t);
      events.add('team.member.left', { teamId, userId: viewer.id, by: 'SELF' });
    });
    await events.publishTo(this.bus);
  }

  async removeMember(viewer: Viewer, teamId: string, userId: string): Promise<void> {
    const events = new PendingEvents();
    await this.teams.transaction(async (t) => {
      const ctx = await loadTeamFor(this.teams, viewer, teamId, t);
      assertTeamAdmin(ctx, viewer);
      ctx.roster.assertCanRemove(viewer.id, userId);
      await this.teams.endMembership(teamId, userId, this.clock.now(), t);
      events.add('team.member.left', { teamId, userId, by: 'ADMIN' });
    });
    await events.publishTo(this.bus);
  }

  /** Giving the role to yourself changes nothing. */
  async transferAdmin(viewer: Viewer, teamId: string, userId: string): Promise<{ userId: string }> {
    await this.teams.transaction(async (t) => {
      const ctx = await loadTeamFor(this.teams, viewer, teamId, t);
      assertTeamAdmin(ctx, viewer);
      ctx.roster.assertCanTransferTo(userId);
      if (userId === viewer.id) return;
      // Demote first: the partial unique index allows one active TEAM_ADMIN per team at every statement.
      await this.teams.setRole(teamId, viewer.id, 'MEMBER', t);
      await this.teams.setRole(teamId, userId, 'TEAM_ADMIN', t);
    });
    return { userId };
  }

  private async detail(viewer: Viewer, teamId: string): Promise<TeamDto> {
    const ctx = await loadTeamFor(this.teams, viewer, teamId);
    const summaries = await this.users.getSummaries(ctx.members.map((m) => m.userId));
    const myRole = ctx.roster.isAdmin(viewer.id) ? 'TEAM_ADMIN' : 'MEMBER';
    return toTeamDto(ctx.team, myRole, ctx.members, summaries);
  }
}

function parseName(raw: string): string {
  const result = TeamName.parse(raw);
  if (!result.ok)
    throw new ValidationError('The request is not valid', { fields: { 'body.name': result.message } });
  return result.value;
}

/** T1: the partial unique index on lower(name) among active teams. */
function nameTaken(e: unknown): never {
  const constraint =
    e instanceof UniqueConstraintError ? (e.parent as { constraint?: string }).constraint : '';
  if (constraint === 'Teams_name_lower_active_unique') {
    throw new ConflictError('This team name is already taken', 'TEAM_NAME_TAKEN');
  }
  throw e;
}
