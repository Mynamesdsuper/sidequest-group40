import { ConflictError } from '../../../shared/errors';
import type { TeamInvitationStatus } from '../models';

/**
 * State machine of a team invitation (data model "State transitions", A-19, TI1).
 * PENDING -> ACCEPTED / DECLINED (the invitee) or REVOKED (the team admin); a new invitation reopens a finished
 * row as PENDING. An ACCEPTED row is reopened only for someone who has left the team since (TM1: rejoining);
 * the service refuses the invitation earlier with ALREADY_MEMBER while they are still a member.
 * Under concurrency the database enforces the same rule: every move out of PENDING is a conditional
 * UPDATE ... WHERE status = 'PENDING' (I1).
 */
export class TeamInvitationState {
  private static readonly NEXT: Record<TeamInvitationStatus, readonly TeamInvitationStatus[]> = {
    PENDING: ['ACCEPTED', 'DECLINED', 'REVOKED'],
    ACCEPTED: ['PENDING'],
    DECLINED: ['PENDING'],
    REVOKED: ['PENDING'],
  };

  static canMove(from: TeamInvitationStatus, to: TeamInvitationStatus): boolean {
    return TeamInvitationState.NEXT[from].includes(to);
  }

  /** A new invitation: create the row, or reopen the existing one (409 if it is still PENDING). */
  static onInvite(existing: TeamInvitationStatus | null): 'CREATE' | 'REOPEN' {
    if (existing === null) return 'CREATE';
    if (!TeamInvitationState.canMove(existing, 'PENDING')) {
      throw new ConflictError('The user already has a pending invitation to this team', 'INVITATION_PENDING');
    }
    return 'REOPEN';
  }
}
