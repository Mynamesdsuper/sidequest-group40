import { DatabaseError, ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize';
import { CATEGORY_IDS } from '../../src/db/seeds/02-categories';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { Category, Mission, MissionAccess, Objective } from '../../src/modules/missions/models';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R02 (P1): the tables of `missions` enforce the frozen data model (M1-M5, O2, G1, MA1) even if a service
// forgot a check. createTestApp() registers the models; the database is the real test database.
createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const base = {
  authorId: DEMO_USER_IDS.alice,
  title: 'Table test mission',
  teaser: 'A short teaser',
  description: 'A description',
  categoryId: CATEGORY_IDS.exploration,
  mode: 'ORDINARY' as const,
};

const objective = (missionId: string, position = 1) => ({
  missionId,
  position,
  title: 'Find the fountain',
  description: 'It is in the main square',
  verificationType: 'SELF' as const,
});

describe('Categories (A-23)', () => {
  test('the seed inserts the six fixed categories, and running it again changes nothing', async () => {
    const names = (await Category.findAll({ order: [['name', 'ASC']] })).map((c) => c.name);
    expect(names).toEqual([
      'Creative challenge',
      'Culture',
      'Exploration',
      'Outdoor',
      'Photography',
      'Puzzle',
    ]);
    await resetDb();
    expect(await Category.count()).toBe(6);
  });
});

describe('Missions table', () => {
  test('fills the defaults: DRAFT, PUBLIC, INDIVIDUAL, maxAttempts 1, version 0', async () => {
    const m = await Mission.create(base);
    expect(m.status).toBe('DRAFT');
    expect(m.visibility).toBe('PUBLIC');
    expect(m.participationType).toBe('INDIVIDUAL');
    expect(m.maxAttempts).toBe(1);
    expect(m.version).toBe(0);
  });

  test('every update increments version (optimistic lock, A-06)', async () => {
    const m = await Mission.create(base);
    await m.update({ title: 'A new title' });
    expect(m.version).toBe(1);
  });

  test.each([
    ['a title shorter than 3 characters (M5)', { title: 'ab' }],
    ['an unknown mode', { mode: 'SPEEDRUN' }],
    ['a SECRET_TIMED mission without time limit (M1)', { mode: 'SECRET_TIMED' }],
    ['a time limit under one minute (M1)', { timeLimitSec: 59 }],
    ['a time limit over seven days (M1)', { timeLimitSec: 604801 }],
    ['a latitude without longitude (M2)', { lat: 40.85 }],
    ['a latitude out of range (M2)', { lat: 91, lng: 14 }],
    ['maxParticipants 0 (M4)', { maxParticipants: 0 }],
    ['maxAttempts 4 (A-13)', { maxAttempts: 4 }],
    ['team sizes on an INDIVIDUAL mission (M3)', { minTeamSize: 2 }],
    ['a TEAM mission without team sizes (M3)', { participationType: 'TEAM' }],
    [
      'a TEAM mission larger than 6 (A-19)',
      { participationType: 'TEAM', minTeamSize: 2, maxTeamSize: 7, minContributors: 1 },
    ],
    [
      'minContributors greater than minTeamSize (M3)',
      { participationType: 'TEAM', minTeamSize: 2, maxTeamSize: 4, minContributors: 3 },
    ],
  ])('refuses %s', async (_label, patch) => {
    await expect(Mission.create({ ...base, ...(patch as object) })).rejects.toBeInstanceOf(DatabaseError);
  });

  test('accepts a valid TEAM mission and a SECRET_TIMED mission with a location', async () => {
    await Mission.create({
      ...base,
      participationType: 'TEAM',
      minTeamSize: 2,
      maxTeamSize: 4,
      minContributors: 2,
    });
    await Mission.create({ ...base, mode: 'SECRET_TIMED', timeLimitSec: 3600, lat: 40.85, lng: 14.27 });
    expect(await Mission.count({ where: { title: base.title } })).toBe(2);
  });

  test('refuses an unknown author or category (foreign keys)', async () => {
    const unknown = '00000000-0000-4000-8000-00000000ffff';
    await expect(Mission.create({ ...base, authorId: unknown })).rejects.toBeInstanceOf(
      ForeignKeyConstraintError,
    );
    await expect(Mission.create({ ...base, categoryId: unknown })).rejects.toBeInstanceOf(
      ForeignKeyConstraintError,
    );
  });
});

describe('Objectives table', () => {
  test('two objectives of a mission cannot share a position', async () => {
    const m = await Mission.create(base);
    await Objective.create(objective(m.id, 1));
    await expect(Objective.create(objective(m.id, 1))).rejects.toBeInstanceOf(UniqueConstraintError);
  });

  test('an ANSWER objective needs an answer hash, and only an ANSWER objective may have one (O2)', async () => {
    const m = await Mission.create(base);
    await expect(Objective.create({ ...objective(m.id), verificationType: 'ANSWER' })).rejects.toBeInstanceOf(
      DatabaseError,
    );
    await expect(Objective.create({ ...objective(m.id), answerHash: 'x'.repeat(60) })).rejects.toBeInstanceOf(
      DatabaseError,
    );
  });

  test('points must be between 0 and 100 (A-12)', async () => {
    const m = await Mission.create(base);
    await expect(Objective.create({ ...objective(m.id), points: 101 })).rejects.toBeInstanceOf(DatabaseError);
  });

  test('deleting a mission deletes its objectives (G1: CASCADE only here)', async () => {
    const m = await Mission.create(base);
    await Objective.create(objective(m.id));
    await m.destroy();
    expect(await Objective.count({ where: { missionId: m.id } })).toBe(0);
  });
});

describe('MissionAccesses table (MA1)', () => {
  test('the same user can hold a MANUAL and an INVITE grant, but not two of the same source', async () => {
    const m = await Mission.create({ ...base, visibility: 'RESTRICTED' });
    const grant = { missionId: m.id, userId: DEMO_USER_IDS.bob, grantedAt: new Date() };
    await MissionAccess.create({ ...grant, source: 'MANUAL' });
    await MissionAccess.create({ ...grant, source: 'INVITE' });
    await expect(MissionAccess.create({ ...grant, source: 'MANUAL' })).rejects.toBeInstanceOf(
      UniqueConstraintError,
    );
  });

  test('a mission with grants cannot be deleted (RESTRICT)', async () => {
    const m = await Mission.create({ ...base, visibility: 'RESTRICTED' });
    await MissionAccess.create({
      missionId: m.id,
      userId: DEMO_USER_IDS.bob,
      source: 'MANUAL',
      grantedAt: new Date(),
    });
    await expect(m.destroy()).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });
});
