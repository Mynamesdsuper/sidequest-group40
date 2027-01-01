import bcrypt from 'bcryptjs';
import request from 'supertest';
import { CATEGORY_IDS } from '../../src/db/seeds/02-categories';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { DEMO_MISSION_IDS } from '../../src/db/seeds/03-missions';
import * as missions from '../../src/modules/missions';
import { MissionAccess, Objective } from '../../src/modules/missions/models';
import { eventBus } from '../../src/shared/events';
import { bindPort, resetPorts } from '../../src/shared/ports';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R02 (P1): the REST API and the public API of `missions`. Every operation has at least one authorization-negative
// case, and the leaks that matter most are checked on the raw JSON: no answerHash ever, no objectives in the
// SECRET_TIMED preview (A-07), 404 for missions the caller may not see (A-16).

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterEach(resetPorts);
afterAll(closeDb);

const ALICE = { email: 'alice@sidequest.test', password: 'Password123!' };
const BOB = { email: 'bob@sidequest.test', password: 'Password123!' };
const ADMIN = { email: 'admin@sidequest.test', password: 'Admin123!' };

const tokens = new Map<string, string>();
async function tokenOf(account: { email: string; password: string }): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send(account).expect(200);
  return res.body.token as string;
}
beforeEach(async () => {
  tokens.clear();
  for (const a of [ALICE, BOB, ADMIN]) tokens.set(a.email, await tokenOf(a));
});
const as = (account: { email: string }) => ({ Authorization: `Bearer ${tokens.get(account.email)}` });

const newMission = (patch: Record<string, unknown> = {}) => ({
  title: 'The lost fountain',
  teaser: 'Find the fountain nobody remembers',
  description: 'Walk through the old town and look for the clues.',
  categoryId: CATEGORY_IDS.exploration,
  mode: 'ORDINARY',
  location: { lat: 40.851234, lng: 14.268765, placeName: 'Piazza del Plebiscito' },
  objectives: [
    { title: 'Reach the square', description: 'Stand in the middle', verificationType: 'SELF', points: 10 },
    {
      title: 'Name the castle',
      description: 'Which castle is by the sea?',
      verificationType: 'ANSWER',
      answer: 'Castel dell Ovo',
      points: 20,
    },
  ],
  ...patch,
});

async function create(patch: Record<string, unknown> = {}, account = ALICE) {
  const res = await request(app)
    .post('/api/v1/missions')
    .set(as(account))
    .send(newMission(patch))
    .expect(201);
  return res.body as { id: string; version: number; objectives: { id: string }[] };
}
async function published(patch: Record<string, unknown> = {}) {
  const m = await create(patch);
  await request(app).post(`/api/v1/missions/${m.id}/publish`).set(as(ALICE)).expect(200);
  return m;
}

function recordEvents(name: 'mission.published' | 'mission.closed' | 'mission.updated') {
  const seen: unknown[] = [];
  const off = eventBus.subscribe(name, (p) => {
    seen.push(p);
  });
  return { seen, off };
}

describe('GET /api/v1/categories', () => {
  test('200 for guests: the six categories of A-23, by name', async () => {
    const res = await request(app).get('/api/v1/categories').expect(200);
    expect(res.body).toHaveLength(6);
    expect(res.body[0]).toEqual({ id: CATEGORY_IDS.creative, name: 'Creative challenge' });
  });
});

describe('POST /api/v1/missions', () => {
  test('201: a DRAFT owned by the caller, whatever authorId or status the body says', async () => {
    const res = await request(app)
      .post('/api/v1/missions')
      .set(as(ALICE))
      .send({ ...newMission(), authorId: DEMO_USER_IDS.bob, status: 'PUBLISHED' })
      .expect(201);
    expect(res.body).toMatchObject({
      status: 'DRAFT',
      author: { id: DEMO_USER_IDS.alice, nickname: 'alice' },
      objectiveCount: 2,
      totalPoints: 30,
      version: 0,
      preview: false,
      location: { lat: 40.851234, lng: 14.268765, placeName: 'Piazza del Plebiscito', approximate: false },
    });
    expect(res.body.objectives.map((o: { position: number }) => o.position)).toEqual([1, 2]);
  });

  test('the answer is stored only as a bcrypt hash of the normalized text, and never returned (O2, A-10)', async () => {
    const res = await request(app).post('/api/v1/missions').set(as(ALICE)).send(newMission()).expect(201);
    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('answerHash');
    expect(raw).not.toContain('Castel dell Ovo');
    const row = await Objective.findOne({ where: { missionId: res.body.id, position: 2 } });
    expect(await bcrypt.compare('castel dell ovo', row!.answerHash!)).toBe(true);
  });

  test('401 without a token', async () => {
    await request(app).post('/api/v1/missions').send(newMission()).expect(401);
  });

  test('400: field rules (Validator) and cross-field rules (MissionRules)', async () => {
    const short = await request(app)
      .post('/api/v1/missions')
      .set(as(ALICE))
      .send(newMission({ title: 'ab' }))
      .expect(400);
    expect(short.body.error.details.fields).toHaveProperty(['body.title']);
    const secret = await request(app)
      .post('/api/v1/missions')
      .set(as(ALICE))
      .send(newMission({ mode: 'SECRET_TIMED' }))
      .expect(400);
    expect(secret.body.error.details.fields).toHaveProperty(['body.timeLimitSec']);
    const noAnswer = await request(app)
      .post('/api/v1/missions')
      .set(as(ALICE))
      .send(newMission({ objectives: [{ title: 'Q', description: 'Q?', verificationType: 'ANSWER' }] }))
      .expect(400);
    expect(noAnswer.body.error.details.fields).toHaveProperty(['body.objectives[0].answer']);
  });

  test('400 for a category that does not exist', async () => {
    const res = await request(app)
      .post('/api/v1/missions')
      .set(as(ALICE))
      .send(newMission({ categoryId: '00000000-0000-4000-8000-00000000ffff' }))
      .expect(400);
    expect(res.body.error.details.fields).toHaveProperty(['body.categoryId']);
  });
});

describe('Lifecycle: publish, close, archive, delete (A-05)', () => {
  test('publish: 200, sets publishedAt, emits mission.published', async () => {
    const m = await create();
    const ev = recordEvents('mission.published');
    const res = await request(app).post(`/api/v1/missions/${m.id}/publish`).set(as(ALICE)).expect(200);
    ev.off();
    expect(res.body.status).toBe('PUBLISHED');
    expect(res.body.publishedAt).not.toBeNull();
    expect(ev.seen).toEqual([{ missionId: m.id, authorId: DEMO_USER_IDS.alice }]);
  });

  test('publish: 400 NO_OBJECTIVES without objectives; 409 INVALID_STATE when already published', async () => {
    const empty = await create({ objectives: [] });
    const res = await request(app).post(`/api/v1/missions/${empty.id}/publish`).set(as(ALICE)).expect(400);
    expect(res.body.error.code).toBe('NO_OBJECTIVES');
    const m = await published();
    const again = await request(app).post(`/api/v1/missions/${m.id}/publish`).set(as(ALICE)).expect(409);
    expect(again.body.error.code).toBe('INVALID_STATE');
  });

  test('404 before 403: another user cannot see a DRAFT (404) and may not close a PUBLISHED mission (403)', async () => {
    const draft = await create();
    await request(app).post(`/api/v1/missions/${draft.id}/publish`).set(as(BOB)).expect(404);
    const m = await published();
    await request(app).post(`/api/v1/missions/${m.id}/close`).set(as(BOB)).expect(403);
  });

  test('close by an admin emits mission.closed by ADMIN; archive only after close', async () => {
    const m = await published();
    await request(app).post(`/api/v1/missions/${m.id}/archive`).set(as(ALICE)).expect(409);
    const ev = recordEvents('mission.closed');
    await request(app).post(`/api/v1/missions/${m.id}/close`).set(as(ADMIN)).expect(200);
    ev.off();
    expect(ev.seen).toEqual([{ missionId: m.id, authorId: DEMO_USER_IDS.alice, by: 'ADMIN' }]);
    const res = await request(app).post(`/api/v1/missions/${m.id}/archive`).set(as(ALICE)).expect(200);
    expect(res.body.status).toBe('ARCHIVED');
  });

  test('delete: 204 for a DRAFT (objectives deleted too), 409 once published, 404 for another user', async () => {
    const draft = await create();
    await request(app).delete(`/api/v1/missions/${draft.id}`).set(as(BOB)).expect(404);
    await request(app).delete(`/api/v1/missions/${draft.id}`).set(as(ALICE)).expect(204);
    expect(await Objective.count({ where: { missionId: draft.id } })).toBe(0);
    const m = await published();
    const res = await request(app).delete(`/api/v1/missions/${m.id}`).set(as(ALICE)).expect(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });

  test('duplicate (A-13): an ARCHIVED mission becomes a new DRAFT with the same objectives and answers', async () => {
    const m = await published();
    await request(app).post(`/api/v1/missions/${m.id}/close`).set(as(ALICE)).expect(200);
    await request(app).post(`/api/v1/missions/${m.id}/archive`).set(as(ALICE)).expect(200);
    await request(app).post(`/api/v1/missions/${m.id}/duplicate`).set(as(BOB)).expect(404);
    const res = await request(app).post(`/api/v1/missions/${m.id}/duplicate`).set(as(ALICE)).expect(201);
    expect(res.body).toMatchObject({ status: 'DRAFT', objectiveCount: 2, publishedAt: null, version: 0 });
    expect(res.body.id).not.toBe(m.id);
    const copy = await missions.getMissionForParticipation(res.body.id);
    expect(await bcrypt.compare('castel dell ovo', copy.objectives[1].answerHash!)).toBe(true);
  });
});

describe('GET /api/v1/missions/{id} (A-07, A-16)', () => {
  test('a DRAFT is 404 for guests and other users, 200 for the author (with version)', async () => {
    const m = await create();
    await request(app).get(`/api/v1/missions/${m.id}`).expect(404);
    await request(app).get(`/api/v1/missions/${m.id}`).set(as(BOB)).expect(404);
    const res = await request(app).get(`/api/v1/missions/${m.id}`).set(as(ALICE)).expect(200);
    expect(res.body.version).toBe(0);
  });

  test('ORDINARY: everybody sees the objectives, never their answer; only the owner gets version', async () => {
    const m = await published();
    const res = await request(app).get(`/api/v1/missions/${m.id}`).expect(200);
    expect(res.body.preview).toBe(false);
    expect(res.body.objectives).toHaveLength(2);
    expect(res.body).not.toHaveProperty('version');
    expect(JSON.stringify(res.body)).not.toContain('answerHash');
  });

  test('SECRET_TIMED before acceptance: preview without objectives, description or exact location', async () => {
    const m = await published({ mode: 'SECRET_TIMED', timeLimitSec: 1800 });
    for (const headers of [{}, as(BOB)]) {
      const res = await request(app).get(`/api/v1/missions/${m.id}`).set(headers).expect(200);
      expect(res.body).toMatchObject({
        preview: true,
        objectiveCount: 2,
        totalPoints: 30,
        timeLimitSec: 1800,
        location: { lat: 40.85, lng: 14.27, approximate: true },
      });
      expect(res.body).not.toHaveProperty('objectives');
      expect(res.body).not.toHaveProperty('description');
      const raw = JSON.stringify(res.body);
      expect(raw).not.toContain('Reach the square');
      expect(raw).not.toContain('Name the castle');
    }
  });

  test('SECRET_TIMED: the author, admins and engaged users see everything', async () => {
    const m = await published({ mode: 'SECRET_TIMED', timeLimitSec: 1800 });
    for (const account of [ALICE, ADMIN]) {
      const res = await request(app).get(`/api/v1/missions/${m.id}`).set(as(account)).expect(200);
      expect(res.body.objectives).toHaveLength(2);
    }
    bindPort('participationQuery', {
      hasStarted: async () => true,
      availability: async () => ({}),
      isUserEngaged: async (_missionId, userId) => userId === DEMO_USER_IDS.bob,
    });
    const res = await request(app).get(`/api/v1/missions/${m.id}`).set(as(BOB)).expect(200);
    expect(res.body.preview).toBe(false);
    expect(res.body.location.approximate).toBe(false);
  });

  test('RESTRICTED: 404 for guests and users outside the allow-list, 200 with a grant', async () => {
    const m = await published({ visibility: 'RESTRICTED' });
    await request(app).get(`/api/v1/missions/${m.id}`).expect(404);
    await request(app).get(`/api/v1/missions/${m.id}`).set(as(BOB)).expect(404);
    expect(await missions.canView({ id: DEMO_USER_IDS.bob, role: 'USER' }, m.id)).toBe(false);
    await MissionAccess.create({
      missionId: m.id,
      userId: DEMO_USER_IDS.bob,
      source: 'MANUAL',
      grantedAt: new Date(),
    });
    await request(app).get(`/api/v1/missions/${m.id}`).set(as(BOB)).expect(200);
    expect(await missions.canView({ id: DEMO_USER_IDS.bob, role: 'USER' }, m.id)).toBe(true);
  });

  test('404 for an id that does not exist; 400 for an id that is not a UUID', async () => {
    await request(app).get('/api/v1/missions/00000000-0000-4000-8000-00000000ffff').expect(404);
    await request(app).get('/api/v1/missions/not-a-uuid').expect(400);
  });
});

describe('PATCH /api/v1/missions/{id} (A-06)', () => {
  test('200: changes the fields sent, bumps version, keeps an answer that is not retyped', async () => {
    const m = await create();
    const objectives = [
      {
        id: m.objectives[1].id,
        title: 'Name the castle',
        description: 'Which castle is by the sea?',
        verificationType: 'ANSWER',
        points: 20,
      },
    ];
    const res = await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 0, title: 'The found fountain', maxParticipants: 5, objectives })
      .expect(200);
    expect(res.body).toMatchObject({ title: 'The found fountain', maxParticipants: 5, objectiveCount: 1 });
    expect(res.body.version).toBe(1);
    const internal = await missions.getMissionForParticipation(m.id);
    expect(await bcrypt.compare('castel dell ovo', internal.objectives[0].answerHash!)).toBe(true);
  });

  test('null removes a clearable field (maxParticipants back to unlimited, location removed)', async () => {
    const m = await create({ maxParticipants: 3 });
    const res = await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 0, maxParticipants: null, location: null })
      .expect(200);
    expect(res.body.maxParticipants).toBeNull();
    expect(res.body.location).toBeNull();
  });

  test('409 VERSION_CONFLICT for a stale version (optimistic lock)', async () => {
    const m = await create();
    await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 0, title: 'First edit' })
      .expect(200);
    const res = await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 0, title: 'Stale edit' })
      .expect(409);
    expect(res.body.error).toMatchObject({ code: 'VERSION_CONFLICT', details: { currentVersion: 1 } });
  });

  test('after the first acceptance: objectives and mode are locked (409 MISSION_LOCKED), the title is not', async () => {
    const m = await published();
    bindPort('participationQuery', {
      hasStarted: async () => true,
      availability: async () => ({}),
      isUserEngaged: async () => false,
    });
    const locked = await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 1, mode: 'SECRET_TIMED', timeLimitSec: 600, objectives: [] })
      .expect(409);
    expect(locked.body.error.code).toBe('MISSION_LOCKED');
    expect(Object.keys(locked.body.error.details.fields).sort()).toEqual([
      'body.mode',
      'body.objectives',
      'body.timeLimitSec',
    ]);
    const ev = recordEvents('mission.updated');
    await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 1, title: 'Renamed' })
      .expect(200);
    ev.off();
    expect(ev.seen).toEqual([{ missionId: m.id, authorId: DEMO_USER_IDS.alice }]);
  });

  test('403 for another user on a PUBLISHED mission, 404 on a DRAFT, 409 on a CLOSED mission', async () => {
    const draft = await create();
    await request(app)
      .patch(`/api/v1/missions/${draft.id}`)
      .set(as(BOB))
      .send({ version: 0, title: 'Mine' })
      .expect(404);
    const m = await published();
    await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(BOB))
      .send({ version: 1, title: 'Mine' })
      .expect(403);
    await request(app).post(`/api/v1/missions/${m.id}/close`).set(as(ALICE)).expect(200);
    const res = await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ version: 2, title: 'Late' })
      .expect(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });

  test('400 without version', async () => {
    const m = await create();
    await request(app)
      .patch(`/api/v1/missions/${m.id}`)
      .set(as(ALICE))
      .send({ title: 'No version' })
      .expect(400);
  });
});

describe('Suspension of an author (A-04, user.sessions.revoked SUSPENDED)', () => {
  test("closes only the author's PUBLISHED missions, with mission.closed by SUSPENSION", async () => {
    const live = await published();
    const draft = await create();
    const ev = recordEvents('mission.closed');
    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/status`)
      .set(as(ADMIN))
      .send({ status: 'SUSPENDED' })
      .expect(200);
    ev.off();
    // Alice's two seeded PUBLISHED missions are closed too (03-missions); her DRAFT is not.
    expect(ev.seen).toEqual(
      expect.arrayContaining([{ missionId: live.id, authorId: DEMO_USER_IDS.alice, by: 'SUSPENSION' }]),
    );
    expect(ev.seen).toHaveLength(3);
    expect((await missions.getMissionForParticipation(live.id)).status).toBe('CLOSED');
    expect((await missions.getMissionForParticipation(draft.id)).status).toBe('DRAFT');
  });
});

describe('GET /api/v1/missions?mine=true (contract-change #115)', () => {
  test("200: a page of the caller's missions in every state, without other authors' missions", async () => {
    await create();
    await published();
    await create({}, BOB);
    const res = await request(app).get('/api/v1/missions?mine=true&pageSize=2').set(as(ALICE)).expect(200);
    // 2 created here + 3 seeded for alice (03-missions); the page holds 2.
    expect(res.body).toMatchObject({ page: 1, pageSize: 2, total: 5 });
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items.every((m: { author: { id: string } }) => m.author.id === DEMO_USER_IDS.alice)).toBe(
      true,
    );
    expect(JSON.stringify(res.body)).not.toContain('answerHash');
  });

  test('401 without a token; 501 for the public search until R03', async () => {
    await request(app).get('/api/v1/missions?mine=true').expect(401);
    const res = await request(app).get('/api/v1/missions').expect(501);
    expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
  });
});

describe('Public API (module-contracts.md, "missions")', () => {
  test('getMissionForParticipation: objectives in order, with answerHash (server only); 404 when missing', async () => {
    const m = await published();
    const internal = await missions.getMissionForParticipation(m.id);
    expect(internal).toMatchObject({ id: m.id, status: 'PUBLISHED', maxAttempts: 1 });
    expect(internal.objectives.map((o) => o.position)).toEqual([1, 2]);
    expect(internal.objectives[0].answerHash).toBeNull();
    await expect(
      missions.getMissionForParticipation('00000000-0000-4000-8000-00000000ffff'),
    ).rejects.toMatchObject({
      status: 404,
    });
  });

  test("listByAuthor: the author's missions in every state, with the exact location", async () => {
    await create();
    await published();
    await create({}, BOB);
    const list = await missions.listByAuthor(DEMO_USER_IDS.alice);
    // 2 created here + 3 seeded (03-missions: fountain, secretCastle, draftMural); none of Bob's.
    expect(list).toHaveLength(5);
    expect(list.map((m) => m.status).sort()).toEqual([
      'DRAFT',
      'DRAFT',
      'PUBLISHED',
      'PUBLISHED',
      'PUBLISHED',
    ]);
    expect(list[0].location?.approximate).toBe(false);
  });
});

describe('Seed 03-missions', () => {
  const DAVE = { email: 'dave@sidequest.test', password: 'Password123!' };

  test('the demo missions follow the same rules: secret preview, RESTRICTED allow-list, hidden DRAFT', async () => {
    const M = DEMO_MISSION_IDS;
    const secret = await request(app).get(`/api/v1/missions/${M.secretCastle}`).expect(200);
    expect(secret.body).toMatchObject({ preview: true, objectiveCount: 3, totalPoints: 70 });
    expect(secret.body).not.toHaveProperty('objectives');

    await request(app).get(`/api/v1/missions/${M.privateMuseum}`).set(as(BOB)).expect(404);
    const dave = await request(app).post('/api/v1/auth/login').send(DAVE).expect(200);
    await request(app)
      .get(`/api/v1/missions/${M.privateMuseum}`)
      .set({ Authorization: `Bearer ${dave.body.token}` })
      .expect(200);

    await request(app).get(`/api/v1/missions/${M.draftMural}`).expect(404);
    const fountain = await missions.getMissionForParticipation(M.fountain);
    expect(await bcrypt.compare('castel dell ovo', fountain.objectives[1].answerHash!)).toBe(true);
  });
});
