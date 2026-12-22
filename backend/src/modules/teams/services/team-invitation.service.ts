import type { Clock } from '../../../shared/clock';
import { ConflictError, NotFoundError } from '../../../shared/errors';
import type { Viewer } from '../../../shared/ports';
import { TeamInvitationState } from '../domain/team-invitation-state';
import { TeamRoster } from '../domain/team-roster';
import { toTeamInvitationDto, type TeamInvitationDto } from '../dto/team.dto';
import type { TeamInvitation, TeamInvitationStatus } from '../models';
import type { TeamRepository } from './team.repository';
import { assertTeamAdmin, loadTeamFor, PendingEvents, type Events, type UserDirectory } from './team.service';

/**
 * Team invitations (R10, A-19, TI1): the team admin invites by nickname, the invitee accepts or declines, the
 * team admin revokes. Lock order everywhere: the Team row first, then the invitation, so two use cases never
 * wait for each other in opposite order.
 */
export class TeamInvitationService {
  constructor(
    private readonly teams: TeamRepository,
    private readonly users: UserDirectory,
    private readonly clock: Clock,
    private readonly bus: Events,
  ) {}

  async invite(viewer: Viewer, teamId: string, nickname: string): Promise<TeamInvitationDto> {
    const invitee = await this.users.findByNickname(nickname);
    const events = new PendingEvents();
    const invitation = await this.teams.transaction(async (t) => {
      const ctx = await loadTeamFor(this.teams, viewer, teamId, t);
      assertTeamAdmin(ctx, viewer);
      if (!invitee) throw new NotFoundError('User not found');
      ctx.roster.assertCanJoin(invitee.id); // ALREADY_MEMBER, TEAM_FULL
      const existing = await this.teams.findInvitationFor(teamId, invitee.id, t);
      const created =
        TeamInvitationState.onInvite(existing?.status ?? null) === 'CREATE'
          ? await this.teams.createInvitation(teamId, viewer.id, invitee.id, t)
          : await this.teams.reopenInvitation(existing!, viewer.id, t);
      events.add('team.invitation.created', {
        invitationId: created.id,
        teamId,
        inviterId: viewer.id,
        inviteeId: invitee.id,
      });
      return created;
    });
    await events.publishTo(this.bus);
    return this.toDtos([invitation]).then(([dto]) => dto);
  }

  /** Team admin only (non-members 404, members 403). */
  async listForTeam(
    viewer: Viewer,
    teamId: string,
    status?: TeamInvitationStatus,
  ): Promise<TeamInvitationDto[]> {
    const ctx = await loadTeamFor(this.teams, viewer, teamId);
    assertTeamAdmin(ctx, viewer);
    return this.toDtos(await this.teams.listInvitations({ teamId, status }));
  }

  /** The invitations the caller received (those of disbanded teams are REVOKED). */
  async listMine(viewer: Viewer, status?: TeamInvitationStatus): Promise<TeamInvitationDto[]> {
    return this.toDtos(await this.teams.listInvitations({ inviteeId: viewer.id, status }));
  }

  /** Re-checks the 6-member cap under the Team row lock: of two accepts on the sixth place, one gets TEAM_FULL. */
  async accept(viewer: Viewer, invitationId: string): Promise<TeamInvitationDto> {
    const invitation = await this.ownInvitation(viewer, invitationId);
    const events = new PendingEvents();
    await this.teams.transaction(async (t) => {
      const team = await this.teams.findActiveTeam(invitation.teamId, t);
      // Re-read under the Team lock: invite (reopen) and disband take the same lock, so the status is stable.
      const current = await this.teams.findInvitation(invitation.id, t);
      if (!team || current?.status !== 'PENDING') throw notPending();
      new TeamRoster(await this.teams.activeMembers(team.id, t)).assertCanJoin(viewer.id);
      const now = this.clock.now();
      if (!(await this.teams.moveFromPending(invitation.id, 'ACCEPTED', now, t))) throw notPending();
      await this.teams.addMember(team.id, viewer.id, 'MEMBER', now, t);
      events.add('team.invitation.responded', { ...eventIds(invitation), response: 'ACCEPTED' });
      events.add('team.member.joined', { teamId: team.id, userId: viewer.id });
    });
    await events.publishTo(this.bus);
    return this.reload(invitationId);
  }

  async decline(viewer: Viewer, invitationId: string): Promise<TeamInvitationDto> {
    const invitation = await this.ownInvitation(viewer, invitationId);
    if (!(await this.teams.moveFromPending(invitation.id, 'DECLINED', this.clock.now()))) throw notPending();
    await this.bus.publish('team.invitation.responded', { ...eventIds(invitation), response: 'DECLINED' });
    return this.reload(invitationId);
  }

  /** Only the admin of the invitation's team (non-members of the team 404, members 403). */
  async revoke(viewer: Viewer, invitationId: string): Promise<TeamInvitationDto> {
    const invitation = await this.teams.findInvitation(invitationId);
    if (!invitation) throw new NotFoundError('Invitation not found');
    await this.teams.transaction(async (t) => {
      const ctx = await loadTeamFor(this.teams, viewer, invitation.teamId, t);
      assertTeamAdmin(ctx, viewer);
      if (!(await this.teams.moveFromPending(invitation.id, 'REVOKED', null, t))) throw notPending();
    });
    return this.reload(invitationId);
  }

  /** An invitation addressed to someone else does not exist for the caller (A-16). */
  private async ownInvitation(viewer: Viewer, id: string): Promise<TeamInvitation> {
    const invitation = await this.teams.findInvitation(id);
    if (!invitation || invitation.inviteeId !== viewer.id) throw new NotFoundError('Invitation not found');
    return invitation;
  }

  private async reload(id: string): Promise<TeamInvitationDto> {
    const invitation = await this.teams.findInvitation(id);
    if (!invitation) throw new NotFoundError('Invitation not found');
    return (await this.toDtos([invitation]))[0];
  }

  private async toDtos(invitations: TeamInvitation[]): Promise<TeamInvitationDto[]> {
    const teams = new Map(
      (await this.teams.findTeams([...new Set(invitations.map((i) => i.teamId))])).map((t) => [t.id, t]),
    );
    const summaries = await this.users.getSummaries(invitations.flatMap((i) => [i.inviterId, i.inviteeId]));
    return invitations
      .filter((i) => teams.has(i.teamId))
      .map((i) => toTeamInvitationDto(i, teams.get(i.teamId)!, summaries));
  }
}

function notPending(): ConflictError {
  return new ConflictError('The invitation is no longer pending', 'INVITATION_NOT_PENDING');
}

function eventIds(i: TeamInvitation) {
  return { invitationId: i.id, teamId: i.teamId, inviterId: i.inviterId, inviteeId: i.inviteeId };
}
