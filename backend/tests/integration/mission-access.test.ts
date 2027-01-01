import request from 'supertest';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { DEMO_MISSION_IDS } from '../../src/db/seeds/03-missions';
import { MissionAccess } from '../../src/modules/missions/models';
import { eventBus } from '../../src/shared/events';
import { getPort } from '../../src/shared/ports';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R07 (P1): the allow-list of RESTRICTED missions (A-16, MA1) and MissionAccessPort.
// Seed 03-missions: `privateMuseum` is RESTRICTED, by carol, and dave has a MANUAL grant; erin has none.
// No resetPorts here: the port bound by register() is what these tests check.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const account = (nickname: string) => ({ email: `${nickname}@sidequest.test`, password: 'Password123!' });
const ADMIN = { email: 'admin@sidequest.test', password: 'Admin123!' };
const MUSEUM = DEMO_MISSION_IDS.privateMuseum;
const FOUNTAIN = DEMO_MISSION_IDS.fountain; // PUBLIC, by alice

const tokens = new Map<string, string>();
beforeEach(async () => {
  tokens.clear();
  for (const [name, acc] of [
    ['alice', account('alice')],
    ['carol', account('carol')],
    ['dave', account('dave')],
    ['erin', account('erin')],
    ['admin', ADMIN],
  ] as const) {
    const res = await request(app).post('/api/v1/auth/login').send(acc).expect(200);
    tokens.set(name, res.body.token as string);
  }
});
const as = (name: string) => ({ Authorization: `Bearer ${tokens.get(name)}` });

function recordEvents(name: 'mission.access.granted' | 'mission.access.revoked') {
  const seen: unknown[] = [];
  const off = eventBus.subscribe(name, (p) => {
    seen.push(p);
  });
  return { seen, off };
}

describe('A-16: a RESTRICTED mission is reachable only by its allow-list', () => {
  test('404 for guests and users without a grant, with the same body as a mission that does not exist', async () => {
    const guest = await request(app).get(`/api/v1/missions/${MUSEUM}`).expect(404);
    const erin = await request(app).get(`/api/v1/missions/${MUSEUM}`).set(as('erin')).expect(404);
    const missing = await request(app)
      .get('/api/v1/missions/00000000-0000-4000-8000-00000000ffff')
      .set(as('erin'))
      .expect(404);
    expect(erin.body).toEqual(missing.body); // nothing tells a hidden mission from a missing one
    expect(guest.body.error.code).toBe('NOT_FOUND');
  });

  test('200 for the granted user, the author and an admin', async () => {
    for (const who of ['dave', 'carol', 'admin'])
      await request(app).get(`/api/v1/missions/${MUSEUM}`).set(as(who)).expect(200);
  });

  test('every access endpoint answers 404, not 403, to a user who cannot see the mission', async () => {
    await request(app).get(`/api/v1/missions/${MUSEUM}/access`).set(as('erin')).expect(404);
    await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('erin'))
      .send({ nickname: 'erin' })
      .expect(404);
    await request(app)
      .delete(`/api/v1/missions/${MUSEUM}/access/${DEMO_USER_IDS.dave}`)
      .set(as('erin'))
      .expect(404);
  });
});

describe('GET /api/v1/missions/{id}/access', () => {
  test('the author gets the allow-list with nickname and source', async () => {
    const res = await request(app).get(`/api/v1/missions/${MUSEUM}/access`).set(as('carol')).expect(200);
    expect(res.body).toEqual([
      {
        user: { id: DEMO_USER_IDS.dave, nickname: 'dave', avatarUrl: null },
        source: 'MANUAL',
        grantedAt: expect.any(String),
      },
    ]);
  });

  test('403 for a granted user and for an admin: only the author manages the list', async () => {
    await request(app).get(`/api/v1/missions/${MUSEUM}/access`).set(as('dave')).expect(403);
    await request(app).get(`/api/v1/missions/${MUSEUM}/access`).set(as('admin')).expect(403);
  });

  test('401 without a token', async () => {
    await request(app).get(`/api/v1/missions/${MUSEUM}/access`).expect(401);
  });
});

describe('POST /api/v1/missions/{id}/access (MANUAL grant)', () => {
  test('grants by nickname: erin can then open the mission, and the event is published', async () => {
    const granted = recordEvents('mission.access.granted');
    const res = await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('carol'))
      .send({ nickname: 'erin' })
      .expect(201);
    granted.off();
    expect(res.body).toMatchObject({ user: { id: DEMO_USER_IDS.erin, nickname: 'erin' }, source: 'MANUAL' });
    expect(granted.seen).toEqual([{ missionId: MUSEUM, userId: DEMO_USER_IDS.erin, source: 'MANUAL' }]);
    await request(app).get(`/api/v1/missions/${MUSEUM}`).set(as('erin')).expect(200);
  });

  test('409 ALREADY_GRANTED for a user already in the list', async () => {
    const res = await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('carol'))
      .send({ nickname: 'dave' })
      .expect(409);
    expect(res.body.error.code).toBe('ALREADY_GRANTED');
  });

  test('409 MISSION_NOT_RESTRICTED on a PUBLIC mission', async () => {
    const res = await request(app)
      .post(`/api/v1/missions/${FOUNTAIN}/access`)
      .set(as('alice'))
      .send({ nickname: 'erin' })
      .expect(409);
    expect(res.body.error.code).toBe('MISSION_NOT_RESTRICTED');
  });

  test('404 for an unknown nickname, 400 for the author and for an empty body', async () => {
    await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('carol'))
      .send({ nickname: 'nobody_here' })
      .expect(404);
    const self = await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('carol'))
      .send({ nickname: 'carol' })
      .expect(400);
    expect(self.body.error.details.fields['body.nickname']).toBeDefined();
    await request(app).post(`/api/v1/missions/${MUSEUM}/access`).set(as('carol')).send({}).expect(400);
  });

  test('403 for a granted user who tries to add someone else', async () => {
    await request(app)
      .post(`/api/v1/missions/${MUSEUM}/access`)
      .set(as('dave'))
      .send({ nickname: 'erin' })
      .expect(403);
  });
});

describe('DELETE /api/v1/missions/{id}/access/{userId} (MA1)', () => {
  test('removes the MANUAL grant: dave gets 404 again, and the event is published', async () => {
    const revoked = recordEvents('mission.access.revoked');
    await request(app)
      .delete(`/api/v1/missions/${MUSEUM}/access/${DEMO_USER_IDS.dave}`)
      .set(as('carol'))
      .expect(204);
    revoked.off();
    expect(revoked.seen).toEqual([{ missionId: MUSEUM, userId: DEMO_USER_IDS.dave, source: 'MANUAL' }]);
    await request(app).get(`/api/v1/missions/${MUSEUM}`).set(as('dave')).expect(404);
  });

  test('an INVITE grant survives: removing MANUAL keeps the access from the invitation', async () => {
    await getPort('missionAccess').grant(MUSEUM, DEMO_USER_IDS.dave, 'INVITE');
    await request(app)
      .delete(`/api/v1/missions/${MUSEUM}/access/${DEMO_USER_IDS.dave}`)
      .set(as('carol'))
      .expect(204);
    await request(app).get(`/api/v1/missions/${MUSEUM}`).set(as('dave')).expect(200);
    // and the INVITE row cannot be removed from here
    await request(app)
      .delete(`/api/v1/missions/${MUSEUM}/access/${DEMO_USER_IDS.dave}`)
      .set(as('carol'))
      .expect(404);
  });

  test('403 for anyone but the author', async () => {
    await request(app)
      .delete(`/api/v1/missions/${MUSEUM}/access/${DEMO_USER_IDS.dave}`)
      .set(as('admin'))
      .expect(403);
    expect(await MissionAccess.count({ where: { missionId: MUSEUM } })).toBe(1);
  });
});

describe('Deleting a RESTRICTED draft with an allow-list (review of #116)', () => {
  test('204: the grants are deleted with the draft, in the same transaction', async () => {
    const draft = await request(app)
      .post('/api/v1/missions')
      .set(as('alice'))
      .send({
        title: 'A private draft',
        teaser: 'Only for friends',
        description: 'Still being written.',
        categoryId: '00000000-0000-4000-8000-0000000000c1',
        mode: 'ORDINARY',
        visibility: 'RESTRICTED',
      })
      .expect(201);
    await request(app)
      .post(`/api/v1/missions/${draft.body.id}/access`)
      .set(as('alice'))
      .send({ nickname: 'erin' })
      .expect(201);
    await getPort('missionAccess').grant(draft.body.id, DEMO_USER_IDS.dave, 'INVITE');

    await request(app).delete(`/api/v1/missions/${draft.body.id}`).set(as('alice')).expect(204);

    await request(app).get(`/api/v1/missions/${draft.body.id}`).set(as('alice')).expect(404);
    expect(await MissionAccess.count({ where: { missionId: draft.body.id } })).toBe(0);
  });
});

describe('MissionAccessPort, bound by register() (R07)', () => {
  test('canView follows A-16', async () => {
    const port = getPort('missionAccess');
    const erin = { id: DEMO_USER_IDS.erin, role: 'USER' as const };
    const dave = { id: DEMO_USER_IDS.dave, role: 'USER' as const };
    expect(await port.canView(null, MUSEUM)).toBe(false);
    expect(await port.canView(erin, MUSEUM)).toBe(false);
    expect(await port.canView(dave, MUSEUM)).toBe(true);
    expect(await port.canView(null, FOUNTAIN)).toBe(true);
  });

  test('grant and revoke are idempotent and publish only on a real change', async () => {
    const port = getPort('missionAccess');
    const granted = recordEvents('mission.access.granted');
    const revoked = recordEvents('mission.access.revoked');
    await port.grant(MUSEUM, DEMO_USER_IDS.erin, 'INVITE');
    await port.grant(MUSEUM, DEMO_USER_IDS.erin, 'INVITE');
    await port.revoke(MUSEUM, DEMO_USER_IDS.erin, 'INVITE');
    await port.revoke(MUSEUM, DEMO_USER_IDS.erin, 'INVITE');
    granted.off();
    revoked.off();
    expect(granted.seen).toHaveLength(1);
    expect(revoked.seen).toHaveLength(1);
  });

  test('grant on a mission that does not exist fails with 404', async () => {
    await expect(
      getPort('missionAccess').grant('00000000-0000-4000-8000-00000000ffff', DEMO_USER_IDS.erin, 'INVITE'),
    ).rejects.toMatchObject({ status: 404 });
  });
});
