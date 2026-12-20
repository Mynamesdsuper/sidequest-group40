import type { AppError } from '../../src/shared/errors';
import { TeamInvitationState } from '../../src/modules/teams/domain/team-invitation-state';
import { TeamName } from '../../src/modules/teams/domain/team-name';
import { MAX_TEAM_MEMBERS, TeamRoster, type RosterMember } from '../../src/modules/teams/domain/team-roster';

// R10 (P3): the pure domain classes of `teams`, with the boundary values of A-19.

const admin: RosterMember = { userId: 'a', role: 'TEAM_ADMIN' };
const members = (n: number): RosterMember[] =>
  Array.from({ length: n }, (_, i) => (i === 0 ? admin : { userId: `m${i}`, role: 'MEMBER' }));

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    return (e as AppError).code;
  }
  return undefined;
}

describe('TeamName', () => {
  test.each([
    ['ab', false],
    ['abc', true],
    ['a'.repeat(30), true],
    ['a'.repeat(31), false],
    ['  ab  ', false],
  ])('"%s" valid: %s', (raw, valid) => {
    expect(TeamName.parse(raw).ok).toBe(valid);
  });

  test('trims and collapses spaces', () => {
    expect(TeamName.parse('  The   Explorers ')).toEqual({ ok: true, value: 'The Explorers' });
  });
});

describe('TeamRoster', () => {
  test(`joining: 5 -> 6 members is allowed, the ${MAX_TEAM_MEMBERS + 1}th is TEAM_FULL`, () => {
    expect(codeOf(() => new TeamRoster(members(5)).assertCanJoin('new'))).toBeUndefined();
    expect(codeOf(() => new TeamRoster(members(6)).assertCanJoin('new'))).toBe('TEAM_FULL');
  });

  test('a member cannot join again', () => {
    expect(codeOf(() => new TeamRoster(members(2)).assertCanJoin('m1'))).toBe('ALREADY_MEMBER');
  });

  test('leaving: a member leaves, the admin must transfer first, the last member disbands', () => {
    expect(new TeamRoster(members(3)).leave('m1')).toBe('LEFT');
    expect(codeOf(() => new TeamRoster(members(3)).leave('a'))).toBe('ADMIN_MUST_TRANSFER');
    expect(new TeamRoster(members(1)).leave('a')).toBe('DISBANDED');
    expect(codeOf(() => new TeamRoster(members(2)).leave('stranger'))).toBe('NOT_FOUND');
  });

  test('removing: not yourself, only members', () => {
    expect(codeOf(() => new TeamRoster(members(3)).assertCanRemove('a', 'm2'))).toBeUndefined();
    expect(codeOf(() => new TeamRoster(members(3)).assertCanRemove('a', 'a'))).toBe('CANNOT_REMOVE_SELF');
    expect(codeOf(() => new TeamRoster(members(3)).assertCanRemove('a', 'x'))).toBe('NOT_FOUND');
  });

  test('transferring the admin role only to a member', () => {
    expect(codeOf(() => new TeamRoster(members(2)).assertCanTransferTo('m1'))).toBeUndefined();
    expect(codeOf(() => new TeamRoster(members(2)).assertCanTransferTo('x'))).toBe('NOT_FOUND');
  });

  test('isAdmin and has', () => {
    const roster = new TeamRoster(members(2));
    expect([roster.isAdmin('a'), roster.isAdmin('m1'), roster.has('m1'), roster.has('x')]).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });
});

describe('TeamInvitationState', () => {
  test('every valid move and some invalid ones', () => {
    for (const to of ['ACCEPTED', 'DECLINED', 'REVOKED'] as const) {
      expect(TeamInvitationState.canMove('PENDING', to)).toBe(true);
      expect(TeamInvitationState.canMove(to, 'PENDING')).toBe(true);
    }
    expect(TeamInvitationState.canMove('PENDING', 'PENDING')).toBe(false);
    expect(TeamInvitationState.canMove('DECLINED', 'ACCEPTED')).toBe(false);
    expect(TeamInvitationState.canMove('REVOKED', 'DECLINED')).toBe(false);
  });

  test('a new invitation creates the row, reopens a finished one, refuses a pending one', () => {
    expect(TeamInvitationState.onInvite(null)).toBe('CREATE');
    expect(TeamInvitationState.onInvite('DECLINED')).toBe('REOPEN');
    expect(TeamInvitationState.onInvite('ACCEPTED')).toBe('REOPEN');
    expect(codeOf(() => TeamInvitationState.onInvite('PENDING'))).toBe('INVITATION_PENDING');
  });
});
