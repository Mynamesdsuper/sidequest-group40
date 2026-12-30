import { EditPolicy, type EditableMission } from '../../src/modules/missions/domain/edit-policy';
import { MissionLifecycle } from '../../src/modules/missions/domain/mission-lifecycle';
import {
  MissionRules,
  normalizeAnswer,
  type MissionSettings,
} from '../../src/modules/missions/domain/mission-rules';
import { VisibilityPolicy, type VisibleMission } from '../../src/modules/missions/domain/visibility-policy';

// R02 (P1): the pure domain classes of `missions`, tested without a database (class diagram of the INGSW doc).

describe('MissionLifecycle (A-05)', () => {
  const lifecycle = new MissionLifecycle();

  test.each([
    ['DRAFT', 'PUBLISH', 'PUBLISHED'],
    ['PUBLISHED', 'CLOSE', 'CLOSED'],
    ['CLOSED', 'ARCHIVE', 'ARCHIVED'],
  ] as const)('%s --%s--> %s', (from, action, to) => {
    expect(lifecycle.next(from, action)).toBe(to);
  });

  test.each([
    ['DRAFT', 'CLOSE'],
    ['DRAFT', 'ARCHIVE'],
    ['PUBLISHED', 'PUBLISH'],
    ['PUBLISHED', 'ARCHIVE'],
    ['CLOSED', 'PUBLISH'],
    ['ARCHIVED', 'PUBLISH'],
    ['ARCHIVED', 'CLOSE'],
    ['ARCHIVED', 'ARCHIVE'],
  ] as const)('refuses %s --%s--> (an ARCHIVED mission is never reopened)', (from, action) => {
    expect(lifecycle.next(from, action)).toBeNull();
  });

  test('only a DRAFT can be deleted; only DRAFT and PUBLISHED can be edited', () => {
    expect(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'].map((s) => lifecycle.canDelete(s as never))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'].map((s) => lifecycle.canEdit(s as never))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('MissionRules (M1-M3, O2)', () => {
  const rules = new MissionRules();
  const ordinary: MissionSettings = {
    mode: 'ORDINARY',
    timeLimitSec: null,
    lat: null,
    lng: null,
    participationType: 'INDIVIDUAL',
    minTeamSize: null,
    maxTeamSize: null,
    minContributors: null,
  };
  const team = { participationType: 'TEAM' as const, minTeamSize: 2, maxTeamSize: 4, minContributors: 2 };

  test('a valid ordinary mission, a timed secret one and a team one pass', () => {
    expect(rules.check(ordinary, [{ verificationType: 'SELF' }])).toEqual({});
    expect(rules.check({ ...ordinary, mode: 'SECRET_TIMED', timeLimitSec: 600 }, [])).toEqual({});
    expect(rules.check({ ...ordinary, ...team }, [])).toEqual({});
  });

  test('M1: SECRET_TIMED needs a time limit', () => {
    expect(rules.check({ ...ordinary, mode: 'SECRET_TIMED' }, [])).toHaveProperty(['body.timeLimitSec']);
  });

  test('M2: lat and lng come together', () => {
    expect(rules.check({ ...ordinary, lat: 40.8 }, [])).toHaveProperty(['body.location']);
  });

  test('M3: team sizes only for TEAM missions, all three, consistent and at most 6', () => {
    expect(rules.check({ ...ordinary, minTeamSize: 2 }, [])).toHaveProperty(['body.participationType']);
    expect(rules.check({ ...ordinary, participationType: 'TEAM' }, [])).toHaveProperty([
      'body.participationType',
    ]);
    expect(rules.check({ ...ordinary, ...team, minTeamSize: 5 }, [])).toHaveProperty(['body.minTeamSize']);
    expect(rules.check({ ...ordinary, ...team, maxTeamSize: 7 }, [])).toHaveProperty(['body.maxTeamSize']);
    expect(rules.check({ ...ordinary, ...team, minContributors: 3 }, [])).toHaveProperty([
      'body.minContributors',
    ]);
  });

  test('O2: an ANSWER objective needs an answer (new or kept), the other types never have one', () => {
    const errors = rules.check(ordinary, [
      { verificationType: 'ANSWER' },
      { verificationType: 'SELF', answer: 'x' },
      { verificationType: 'ANSWER', answer: 'Vesuvio' },
      { verificationType: 'ANSWER', keepsAnswer: true },
    ]);
    expect(Object.keys(errors).sort()).toEqual(['body.objectives[0].answer', 'body.objectives[1].answer']);
  });

  test('normalizeAnswer (A-10): trimmed, inner spaces collapsed, lowercase', () => {
    expect(normalizeAnswer('  Castel   dell\tOvo \n')).toBe('castel dell ovo');
  });
});

describe('EditPolicy (A-06)', () => {
  const policy = new EditPolicy();
  const current: EditableMission = {
    title: 'Old title',
    teaser: 'Teaser',
    description: 'Description',
    conditions: null,
    categoryId: 'c1',
    mode: 'ORDINARY',
    timeLimitSec: null,
    lat: null,
    lng: null,
    placeName: null,
    visibility: 'RESTRICTED',
    participationType: 'INDIVIDUAL',
    minTeamSize: null,
    maxTeamSize: null,
    minContributors: null,
    maxParticipants: 10,
    maxAttempts: 1,
  };

  test('before the first acceptance everything is editable', () => {
    const wanted = { ...current, mode: 'SECRET_TIMED' as const, timeLimitSec: 60, maxParticipants: 1 };
    expect(policy.check(current, wanted, false, true)).toEqual({ ok: true });
  });

  test('after it: title, teaser, description and conditions stay free', () => {
    const wanted = { ...current, title: 'New', teaser: 'New', description: 'New', conditions: 'Bring water' };
    expect(policy.check(current, wanted, true, false)).toEqual({ ok: true });
  });

  test.each([
    ['mode', { mode: 'SECRET_TIMED' as const }],
    ['timeLimitSec', { timeLimitSec: 600 }],
    ['categoryId', { categoryId: 'c2' }],
    ['maxAttempts', { maxAttempts: 2 }],
    ['lat', { lat: 1, lng: 1 }],
  ])('after it: %s is locked', (field, patch) => {
    const r = policy.check(current, { ...current, ...patch }, true, false);
    expect(r.ok).toBe(false);
    expect(r.ok ? {} : r.fields).toHaveProperty([`body.${field}`]);
  });

  test('after it: the objectives are locked', () => {
    expect(policy.check(current, current, true, true)).toEqual({
      ok: false,
      fields: { 'body.objectives': 'are locked after the first acceptance' },
    });
  });

  test('after it: capacity only goes up, and unlimited (null) is the top', () => {
    expect(policy.check(current, { ...current, maxParticipants: 20 }, true, false).ok).toBe(true);
    expect(policy.check(current, { ...current, maxParticipants: null }, true, false).ok).toBe(true);
    expect(policy.check(current, { ...current, maxParticipants: 5 }, true, false).ok).toBe(false);
    const unlimited = { ...current, maxParticipants: null };
    expect(policy.check(unlimited, { ...unlimited, maxParticipants: 50 }, true, false).ok).toBe(false);
  });

  test('after it: visibility only widens (RESTRICTED -> PUBLIC)', () => {
    expect(policy.check(current, { ...current, visibility: 'PUBLIC' }, true, false).ok).toBe(true);
    const pub = { ...current, visibility: 'PUBLIC' as const };
    expect(policy.check(pub, { ...pub, visibility: 'RESTRICTED' }, true, false).ok).toBe(false);
  });
});

describe('VisibilityPolicy (A-05, A-07, A-16)', () => {
  const policy = new VisibilityPolicy();
  const author = { id: 'author', role: 'USER' as const };
  const other = { id: 'other', role: 'USER' as const };
  const admin = { id: 'admin', role: 'ADMIN' as const };
  const none = { hasGrant: false, engaged: false };
  const m = (patch: Partial<VisibleMission> = {}): VisibleMission => ({
    authorId: 'author',
    status: 'PUBLISHED',
    visibility: 'PUBLIC',
    mode: 'ORDINARY',
    ...patch,
  });

  test('a PUBLISHED or CLOSED PUBLIC mission is visible to everybody, guests included', () => {
    expect(policy.canSee(m(), null, none)).toBe(true);
    expect(policy.canSee(m({ status: 'CLOSED' }), other, none)).toBe(true);
  });

  test('a DRAFT only to the author and admins', () => {
    const draft = m({ status: 'DRAFT' });
    expect([author, admin, other, null].map((v) => policy.canSee(draft, v, none))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  test('ARCHIVED: author, admins and past participants (A-05)', () => {
    const archived = m({ status: 'ARCHIVED' });
    expect(policy.canSee(archived, other, none)).toBe(false);
    expect(policy.canSee(archived, other, { hasGrant: false, engaged: true })).toBe(true);
    expect(policy.canSee(archived, admin, none)).toBe(true);
  });

  test('RESTRICTED: only with a grant or a participation (A-16)', () => {
    const restricted = m({ visibility: 'RESTRICTED' });
    expect(policy.canSee(restricted, null, none)).toBe(false);
    expect(policy.canSee(restricted, other, none)).toBe(false);
    expect(policy.canSee(restricted, other, { hasGrant: true, engaged: false })).toBe(true);
    expect(policy.canSee(restricted, author, none)).toBe(true);
  });

  test('objectives: ORDINARY to whoever sees it; SECRET_TIMED only to author, admins and engaged users (A-07)', () => {
    expect(policy.seesObjectives(m(), null, none)).toBe(true);
    const secret = m({ mode: 'SECRET_TIMED' });
    expect(policy.seesObjectives(secret, null, none)).toBe(false);
    expect(policy.seesObjectives(secret, other, none)).toBe(false);
    expect(policy.seesObjectives(secret, other, { hasGrant: false, engaged: true })).toBe(true);
    expect(policy.seesObjectives(secret, author, none)).toBe(true);
    expect(policy.seesObjectives(secret, admin, none)).toBe(true);
  });
});
