import { v, type Infer } from '../../../shared/validation';
import type { UserSummary } from '../../users';
import {
  TEAM_INVITATION_STATUSES,
  type Team,
  type TeamInvitation,
  type TeamInvitationStatus,
  type TeamRole,
} from '../models';

// Request rules of the `teams` module (A-26). v.object keeps only the listed fields: user IDs never come from
// the body except as the target of an admin action, and the caller is always the Viewer.

/** Raw length only; TeamName (domain) trims and applies the 3-30 rule. */
export const teamNameBody = v.object({ name: v.string({ min: 1, max: 60 }) });
export type TeamNameBody = Infer<typeof teamNameBody>;

export const inviteBody = v.object({ nickname: v.string({ min: 1, max: 30 }) });
export type InviteBody = Infer<typeof inviteBody>;

export const transferAdminBody = v.object({ userId: v.uuid() });
export type TransferAdminBody = Infer<typeof transferAdminBody>;

export const idParams = v.object({ id: v.uuid() });
export type IdParams = Infer<typeof idParams>;

export const memberParams = v.object({ id: v.uuid(), userId: v.uuid() });
export type MemberParams = Infer<typeof memberParams>;

export const invitationStatusQuery = v.object({ status: v.enum(TEAM_INVITATION_STATUSES).optional() });
export type InvitationStatusQuery = Infer<typeof invitationStatusQuery>;

// --- Response DTOs ------------------------------------------------------------------------------------------

export interface TeamMemberDto {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  role: TeamRole;
  joinedAt: string;
}

/** GET /teams/{id}, POST /teams, PATCH /teams/{id}: for members only. */
export interface TeamDto {
  id: string;
  name: string;
  createdAt: string;
  myRole: TeamRole;
  members: TeamMemberDto[];
}

/** A row of GET /me/teams. */
export interface MyTeamDto {
  id: string;
  name: string;
  role: TeamRole;
  memberCount: number;
}

export interface TeamInvitationDto {
  id: string;
  status: TeamInvitationStatus;
  createdAt: string;
  respondedAt: string | null;
  team: { id: string; name: string };
  inviter: UserSummary | null;
  invitee: UserSummary | null;
}

export interface MemberRow {
  userId: string;
  role: TeamRole;
  joinedAt: Date;
}

/** A user missing from `summaries` (should not happen: users are never deleted) is shown as "unknown". */
export function toTeamDto(
  team: Team,
  myRole: TeamRole,
  members: MemberRow[],
  summaries: Map<string, UserSummary>,
): TeamDto {
  return {
    id: team.id,
    name: team.name,
    createdAt: team.createdAt.toISOString(),
    myRole,
    members: members.map((m) => ({
      userId: m.userId,
      nickname: summaries.get(m.userId)?.nickname ?? 'unknown',
      avatarUrl: summaries.get(m.userId)?.avatarUrl ?? null,
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
    })),
  };
}

export function toTeamInvitationDto(
  invitation: TeamInvitation,
  team: Team,
  summaries: Map<string, UserSummary>,
): TeamInvitationDto {
  return {
    id: invitation.id,
    status: invitation.status,
    createdAt: invitation.createdAt.toISOString(),
    respondedAt: invitation.respondedAt ? invitation.respondedAt.toISOString() : null,
    team: { id: team.id, name: team.name },
    inviter: summaries.get(invitation.inviterId) ?? null,
    invitee: summaries.get(invitation.inviteeId) ?? null,
  };
}
