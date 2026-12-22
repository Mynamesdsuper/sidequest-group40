import type { Transaction } from 'sequelize';
import type { RosterMember } from '../domain/team-roster';
import type { MemberRow } from '../dto/team.dto';
import { Team, TeamInvitation, TeamMembership, type TeamInvitationStatus, type TeamRole } from '../models';

/**
 * Data access of the `teams` module (Repository): the only place that queries Teams, TeamMemberships and
 * TeamInvitations. Methods that are part of a use case take the caller's transaction.
 */
export class TeamRepository {
  transaction<T>(work: (t: Transaction) => Promise<T>): Promise<T> {
    return Team.sequelize!.transaction(work);
  }

  // --- Teams ------------------------------------------------------------------------------------------------

  /** An active (not disbanded) team. With a transaction, the row is locked (SELECT ... FOR UPDATE). */
  findActiveTeam(id: string, transaction?: Transaction): Promise<Team | null> {
    return Team.findOne({
      where: { id, disbandedAt: null },
      ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {}),
    });
  }

  findTeams(ids: string[]): Promise<Team[]> {
    return ids.length ? Team.findAll({ where: { id: ids } }) : Promise.resolve([]);
  }

  createTeam(name: string, createdById: string, transaction: Transaction): Promise<Team> {
    return Team.create({ name, createdById }, { transaction });
  }

  async rename(team: Team, name: string, transaction: Transaction): Promise<Team> {
    return team.update({ name }, { transaction });
  }

  /** A-19: the team stays (participations point to it); its pending invitations end as REVOKED. */
  async disband(team: Team, now: Date, transaction: Transaction): Promise<void> {
    await team.update({ disbandedAt: now }, { transaction });
    await TeamInvitation.update(
      { status: 'REVOKED' },
      { where: { teamId: team.id, status: 'PENDING' }, transaction },
    );
  }

  // --- Memberships ------------------------------------------------------------------------------------------

  async activeMembers(teamId: string, transaction?: Transaction): Promise<(RosterMember & MemberRow)[]> {
    const rows = await TeamMembership.findAll({
      where: { teamId, leftAt: null },
      order: [['joinedAt', 'ASC']],
      transaction,
    });
    return rows.map((m) => ({ userId: m.userId, role: m.role, joinedAt: m.joinedAt }));
  }

  async addMember(
    teamId: string,
    userId: string,
    role: TeamRole,
    now: Date,
    transaction: Transaction,
  ): Promise<void> {
    await TeamMembership.create({ teamId, userId, role, joinedAt: now }, { transaction });
  }

  async endMembership(teamId: string, userId: string, now: Date, transaction: Transaction): Promise<void> {
    await TeamMembership.update({ leftAt: now }, { where: { teamId, userId, leftAt: null }, transaction });
  }

  async setRole(teamId: string, userId: string, role: TeamRole, transaction: Transaction): Promise<void> {
    await TeamMembership.update({ role }, { where: { teamId, userId, leftAt: null }, transaction });
  }

  /** Active memberships of a user in active teams. */
  async membershipsOf(userId: string): Promise<{ team: Team; role: TeamRole }[]> {
    const rows = await TeamMembership.findAll({
      where: { userId, leftAt: null },
      include: [{ model: Team, as: 'team', where: { disbandedAt: null }, required: true }],
      order: [['joinedAt', 'ASC']],
    });
    return rows.map((m) => ({ team: (m as TeamMembership & { team: Team }).team, role: m.role }));
  }

  async memberCounts(teamIds: string[]): Promise<Map<string, number>> {
    if (!teamIds.length) return new Map();
    const rows = (await TeamMembership.count({
      where: { teamId: teamIds, leftAt: null },
      group: ['teamId'],
    })) as unknown as { teamId: string; count: number }[];
    return new Map(rows.map((r) => [r.teamId, Number(r.count)]));
  }

  async isActiveMember(teamId: string, userId: string, role?: TeamRole): Promise<boolean> {
    const count = await TeamMembership.count({
      where: { teamId, userId, leftAt: null, ...(role ? { role } : {}) },
      include: [{ model: Team, as: 'team', where: { disbandedAt: null }, required: true }],
    });
    return count > 0;
  }

  // --- Invitations ------------------------------------------------------------------------------------------

  findInvitation(id: string, transaction?: Transaction): Promise<TeamInvitation | null> {
    return TeamInvitation.findByPk(id, { transaction });
  }

  findInvitationFor(
    teamId: string,
    inviteeId: string,
    transaction: Transaction,
  ): Promise<TeamInvitation | null> {
    return TeamInvitation.findOne({ where: { teamId, inviteeId }, transaction });
  }

  createInvitation(teamId: string, inviterId: string, inviteeId: string, transaction: Transaction) {
    return TeamInvitation.create({ teamId, inviterId, inviteeId, status: 'PENDING' }, { transaction });
  }

  /** TI1: the same row becomes PENDING again, with the new inviter. */
  reopenInvitation(invitation: TeamInvitation, inviterId: string, transaction: Transaction) {
    return invitation.update({ status: 'PENDING', inviterId, respondedAt: null }, { transaction });
  }

  /**
   * I1: the move out of PENDING is a conditional UPDATE, so of two concurrent answers only one updates the row.
   * Returns false when the invitation was no longer PENDING.
   */
  async moveFromPending(
    id: string,
    to: Exclude<TeamInvitationStatus, 'PENDING'>,
    respondedAt: Date | null,
    transaction?: Transaction,
  ): Promise<boolean> {
    const [count] = await TeamInvitation.update(
      { status: to, respondedAt },
      { where: { id, status: 'PENDING' }, transaction },
    );
    return count === 1;
  }

  listInvitations(where: { teamId?: string; inviteeId?: string; status?: TeamInvitationStatus }) {
    const filter = Object.fromEntries(Object.entries(where).filter(([, value]) => value !== undefined));
    return TeamInvitation.findAll({ where: filter, order: [['updatedAt', 'DESC']] });
  }

  /** For the port: ids of the active teams of a user. */
  async activeTeamIdsOf(userId: string): Promise<string[]> {
    return (await this.membershipsOf(userId)).map((m) => m.team.id);
  }
}
