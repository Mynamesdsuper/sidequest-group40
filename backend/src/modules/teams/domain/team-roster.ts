import { ConflictError, NotFoundError } from '../../../shared/errors';
import type { TeamRole } from '../models';

export interface RosterMember {
  userId: string;
  role: TeamRole;
}

/** A-19: a team has at most 6 active members. */
export const MAX_TEAM_MEMBERS = 6;

/** What happens to the team when a member leaves. */
export type LeaveOutcome = 'LEFT' | 'DISBANDED';

/**
 * The active members of one team and the membership rules of A-19 (pure: no database, no clock).
 * The service loads the roster under a lock on the Team row, asks the roster, then writes the result.
 */
export class TeamRoster {
  constructor(private readonly members: readonly RosterMember[]) {}

  get size(): number {
    return this.members.length;
  }

  has(userId: string): boolean {
    return this.members.some((m) => m.userId === userId);
  }

  isAdmin(userId: string): boolean {
    return this.members.some((m) => m.userId === userId && m.role === 'TEAM_ADMIN');
  }

  /** Before inviting or accepting: not already in, and room for one more. */
  assertCanJoin(userId: string): void {
    if (this.has(userId))
      throw new ConflictError('The user is already a member of the team', 'ALREADY_MEMBER');
    if (this.size >= MAX_TEAM_MEMBERS) {
      throw new ConflictError(`A team has at most ${MAX_TEAM_MEMBERS} members`, 'TEAM_FULL');
    }
  }

  /** The admin must hand over the role first, unless they are the last member: then the team is disbanded. */
  leave(userId: string): LeaveOutcome {
    if (!this.has(userId)) throw new NotFoundError('Team not found');
    if (this.size === 1) return 'DISBANDED';
    if (this.isAdmin(userId)) {
      throw new ConflictError(
        'Give the team admin role to another member before leaving',
        'ADMIN_MUST_TRANSFER',
      );
    }
    return 'LEFT';
  }

  /** The caller is the admin (checked by the service); they leave with leave(), never by removing themself. */
  assertCanRemove(adminId: string, userId: string): void {
    if (adminId === userId)
      throw new ConflictError('Use "leave" to leave your own team', 'CANNOT_REMOVE_SELF');
    if (!this.has(userId)) throw new NotFoundError('Member not found');
  }

  /** The new admin must be an active member. */
  assertCanTransferTo(userId: string): void {
    if (!this.has(userId)) throw new NotFoundError('Member not found');
  }
}
