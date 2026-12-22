import request from 'supertest';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { DEMO_TEAM_IDS } from '../../src/db/seeds/04-teams';
import * as teams from '../../src/modules/teams';
import { eventBus } from '../../src/shared/events';
import { getPort } from '../../src/shared/ports';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R10 (P3): teams, membership and team invitations (module-contracts.md, "teams"; A-19).
// Seed 04-teams: "Night Owls" (alice admin, bob) and "Map Makers" (carol admin, dave), plus a PENDING
// invitation of Night Owls to erin.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const PASSWORD = 'Password123!';
const tokens = new Map<string, string>();

async function tokenOf(nickname: string): Promise<string> {
  const cached = tokens.get(nickname);
  if (cached) return cached;
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: `${nickname}@sidequest.test`, password: nickname === 'admin' ? 'Admin123!' : PASSWORD })
    .expect(200);
  tokens.set(nickname, res.body.token);
  return res.body.token as string;
}

/** Tokens stay valid across tests: the seeded users and their tokenVersion never change here. */
const as = async (nickname: string) => ({ Authorization: `Bearer ${await tokenOf(nickname)}` });

async function createTeam(owner: string, name: string): Promise<string> {
  const res = await request(app)
    .post('/api/v1/teams')
    .set(await as(owner))
    .send({ name })
    .expect(201);
  return res.body.id as string;
}

async function inviteAndAccept(teamId: string, admin: string, nickname: string): Promise<void> {
  const inv = await request(app)
    .post(`/api/v1/teams/${teamId}/invitations`)
    .set(await as(admin))
    .send({ nickname })
    .expect(201);
  await request(app)
    .post(`/api/v1/team-invitations/${inv.body.id}/accept`)
    .set(await as(nickname))
    .expect(200);
}

describe('creating and reading teams', () => {
  test('201: the creator is TEAM_ADMIN; the name is trimmed; it appears in GET /me/teams', async () => {
    const res = await request(app)
      .post('/api/v1/teams')
      .set(await as('erin'))
      .send({ name: '  Sea   Gulls ', id: 'ignored', createdById: DEMO_USER_IDS.bob })
      .expect(201);
    expect(res.body).toMatchObject({ name: 'Sea Gulls', myRole: 'TEAM_ADMIN' });
    expect(res.body.members).toEqual([
      expect.objectContaining({ userId: DEMO_USER_IDS.erin, nickname: 'erin', role: 'TEAM_ADMIN' }),
    ]);

    const mine = await request(app)
      .get('/api/v1/me/teams')
      .set(await as('erin'))
      .expect(200);
    expect(mine.body).toEqual([{ id: res.body.id, name: 'Sea Gulls', role: 'TEAM_ADMIN', memberCount: 1 }]);
  });

  test('400 for a name of 2 or 31 characters', async () => {
    for (const name of ['ab', 'a'.repeat(31)]) {
      const res = await request(app)
        .post('/api/v1/teams')
        .set(await as('erin'))
        .send({ name })
        .expect(400);
      expect(res.body.error.details.fields).toHaveProperty(['body.name']);
    }
  });

  test('409 TEAM_NAME_TAKEN for an active name in another case; a disbanded team frees its name', async () => {
    const taken = await request(app)
      .post('/api/v1/teams')
      .set(await as('erin'))
      .send({ name: 'NIGHT OWLS' })
      .expect(409);
    expect(taken.body.error.code).toBe('TEAM_NAME_TAKEN');

    const id = await createTeam('erin', 'Short Lived');
    await request(app)
      .post(`/api/v1/teams/${id}/leave`)
      .set(await as('erin'))
      .expect(204);
    await request(app)
      .post('/api/v1/teams')
      .set(await as('erin'))
      .send({ name: 'short lived' })
      .expect(201);
  });

  test('GET /teams/{id}: members see members and roles', async () => {
    const res = await request(app)
      .get(`/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`)
      .set(await as('bob'))
      .expect(200);
    expect(res.body.myRole).toBe('MEMBER');
    expect(
      res.body.members.map((m: { nickname: string; role: string }) => `${m.nickname}:${m.role}`),
    ).toEqual(['alice:TEAM_ADMIN', 'bob:MEMBER']);
  });

  test('authorization-negative: a non-member gets 404 on the team and on its invitations; unauthenticated 401', async () => {
    const team = `/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`;
    expect(
      (
        await request(app)
          .get(team)
          .set(await as('carol'))
          .expect(404)
      ).body.error.code,
    ).toBe('NOT_FOUND');
    await request(app)
      .get(`${team}/invitations`)
      .set(await as('carol'))
      .expect(404);
    await request(app)
      .patch(team)
      .set(await as('carol'))
      .send({ name: 'Hijacked' })
      .expect(404);
    await request(app).get(team).expect(401);
  });

  test('authorization-negative: a member who is not the team admin gets 403 on admin actions', async () => {
    const team = `/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`;
    const bob = await as('bob');
    await request(app).patch(team).set(bob).send({ name: 'Renamed' }).expect(403);
    await request(app).post(`${team}/invitations`).set(bob).send({ nickname: 'dave' }).expect(403);
    await request(app).delete(`${team}/members/${DEMO_USER_IDS.alice}`).set(bob).expect(403);
    await request(app)
      .post(`${team}/transfer-admin`)
      .set(bob)
      .send({ userId: DEMO_USER_IDS.bob })
      .expect(403);
  });

  test('PATCH renames (team admin)', async () => {
    const res = await request(app)
      .patch(`/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`)
      .set(await as('alice'))
      .send({ name: 'Night Hawks' })
      .expect(200);
    expect(res.body.name).toBe('Night Hawks');
  });
});

describe('team invitations', () => {
  test('invite by nickname, the invitee sees it and accepts: they become MEMBER; events after the commit', async () => {
    const seen: string[] = [];
    const off = [
      eventBus.subscribe('team.invitation.created', () => void seen.push('created')),
      eventBus.subscribe('team.invitation.responded', (e) => void seen.push(`responded:${e.response}`)),
      eventBus.subscribe('team.member.joined', (e) => void seen.push(`joined:${e.userId}`)),
    ];
    try {
      const inv = await request(app)
        .post(`/api/v1/teams/${DEMO_TEAM_IDS.mapMakers}/invitations`)
        .set(await as('carol'))
        .send({ nickname: 'ERIN' })
        .expect(201);
      expect(inv.body).toMatchObject({
        status: 'PENDING',
        team: { name: 'Map Makers' },
        invitee: { nickname: 'erin' },
      });

      const received = await request(app)
        .get('/api/v1/me/team-invitations?status=PENDING')
        .set(await as('erin'))
        .expect(200);
      expect(received.body.map((i: { team: { name: string } }) => i.team.name).sort()).toEqual([
        'Map Makers',
        'Night Owls',
      ]);

      const accepted = await request(app)
        .post(`/api/v1/team-invitations/${inv.body.id}/accept`)
        .set(await as('erin'))
        .expect(200);
      expect(accepted.body.status).toBe('ACCEPTED');
      expect(await teams.isMember(DEMO_TEAM_IDS.mapMakers, DEMO_USER_IDS.erin)).toBe(true);
      expect(seen).toEqual(['created', 'responded:ACCEPTED', `joined:${DEMO_USER_IDS.erin}`]);
    } finally {
      off.forEach((unsubscribe) => unsubscribe());
    }
  });

  test('409 on invitations: ALREADY_MEMBER, INVITATION_PENDING; 404 for an unknown nickname', async () => {
    const url = `/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}/invitations`;
    const alice = await as('alice');
    expect(
      (await request(app).post(url).set(alice).send({ nickname: 'bob' }).expect(409)).body.error.code,
    ).toBe('ALREADY_MEMBER');
    expect(
      (await request(app).post(url).set(alice).send({ nickname: 'erin' }).expect(409)).body.error.code,
    ).toBe('INVITATION_PENDING');
    await request(app).post(url).set(alice).send({ nickname: 'nobody_here' }).expect(404);
  });

  test('an invitation of someone else is 404; decline, then a second answer is 409 INVITATION_NOT_PENDING', async () => {
    const [inv] = (
      await request(app)
        .get('/api/v1/me/team-invitations')
        .set(await as('erin'))
        .expect(200)
    ).body;
    await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/accept`)
      .set(await as('bob'))
      .expect(404);
    await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/decline`)
      .set(await as('erin'))
      .expect(200);
    const again = await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/accept`)
      .set(await as('erin'))
      .expect(409);
    expect(again.body.error.code).toBe('INVITATION_NOT_PENDING');
  });

  test('revoke: team admin only (403 for a member); then the invitee cannot accept', async () => {
    const [inv] = (
      await request(app)
        .get(`/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}/invitations?status=PENDING`)
        .set(await as('alice'))
        .expect(200)
    ).body;
    await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/revoke`)
      .set(await as('bob'))
      .expect(403);
    await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/revoke`)
      .set(await as('dave'))
      .expect(404);
    const revoked = await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/revoke`)
      .set(await as('alice'))
      .expect(200);
    expect(revoked.body.status).toBe('REVOKED');
    await request(app)
      .post(`/api/v1/team-invitations/${inv.id}/accept`)
      .set(await as('erin'))
      .expect(409);
  });

  test('A-19: at most 6 members; of two concurrent accepts for the sixth place, one gets TEAM_FULL', async () => {
    // A seventh account, besides the six demo users.
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'frank@sidequest.test', nickname: 'frank', password: PASSWORD })
      .expect(201);

    const id = await createTeam('alice', 'Full House');
    for (const nickname of ['bob', 'carol', 'dave', 'erin']) await inviteAndAccept(id, 'alice', nickname);
    // 5 members: two invitations are still possible, but only one place is left.
    const invite = async (nickname: string) =>
      (
        await request(app)
          .post(`/api/v1/teams/${id}/invitations`)
          .set(await as('alice'))
          .send({ nickname })
          .expect(201)
      ).body.id as string;
    const [toAdmin, toFrank] = [await invite('admin'), await invite('frank')];
    const results = await Promise.all([
      request(app)
        .post(`/api/v1/team-invitations/${toAdmin}/accept`)
        .set(await as('admin')),
      request(app)
        .post(`/api/v1/team-invitations/${toFrank}/accept`)
        .set(await as('frank')),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe('TEAM_FULL');
    expect(await teams.membersOf(id)).toHaveLength(6);

    // The loser's invitation is still PENDING, but a full team refuses any invitation first.
    const loser = results[0].status === 409 ? 'admin' : 'frank';
    const full = await request(app)
      .post(`/api/v1/teams/${id}/invitations`)
      .set(await as('alice'))
      .send({ nickname: loser })
      .expect(409);
    expect(full.body.error.code).toBe('TEAM_FULL');
  });
});

describe('leaving, removing, transferring', () => {
  test('ADMIN_MUST_TRANSFER, then transfer and leave; the old admin is gone, the new one is admin', async () => {
    const team = `/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`;
    const alice = await as('alice');
    expect((await request(app).post(`${team}/leave`).set(alice).expect(409)).body.error.code).toBe(
      'ADMIN_MUST_TRANSFER',
    );
    await request(app)
      .post(`${team}/transfer-admin`)
      .set(alice)
      .send({ userId: DEMO_USER_IDS.carol })
      .expect(404);
    await request(app)
      .post(`${team}/transfer-admin`)
      .set(alice)
      .send({ userId: DEMO_USER_IDS.bob })
      .expect(200, { userId: DEMO_USER_IDS.bob });
    await request(app).post(`${team}/leave`).set(alice).expect(204);
    expect(await teams.isAdmin(DEMO_TEAM_IDS.nightOwls, DEMO_USER_IDS.bob)).toBe(true);
    await request(app).get(team).set(alice).expect(404);
  });

  test('the admin removes a member (not themself); the removed member can be invited again', async () => {
    const team = `/api/v1/teams/${DEMO_TEAM_IDS.mapMakers}`;
    const carol = await as('carol');
    expect(
      (await request(app).delete(`${team}/members/${DEMO_USER_IDS.carol}`).set(carol).expect(409)).body.error
        .code,
    ).toBe('CANNOT_REMOVE_SELF');
    await request(app).delete(`${team}/members/${DEMO_USER_IDS.dave}`).set(carol).expect(204);
    await request(app)
      .get(team)
      .set(await as('dave'))
      .expect(404);
    await inviteAndAccept(DEMO_TEAM_IDS.mapMakers, 'carol', 'dave');
    expect(await teams.membersOf(DEMO_TEAM_IDS.mapMakers)).toEqual([DEMO_USER_IDS.carol, DEMO_USER_IDS.dave]);
  });

  test('the last member leaving disbands the team: 404 for everybody, pending invitations REVOKED', async () => {
    const team = `/api/v1/teams/${DEMO_TEAM_IDS.nightOwls}`;
    await request(app)
      .post(`${team}/leave`)
      .set(await as('bob'))
      .expect(204);
    await request(app)
      .post(`${team}/leave`)
      .set(await as('alice'))
      .expect(204);
    await request(app)
      .get(team)
      .set(await as('alice'))
      .expect(404);
    const [inv] = (
      await request(app)
        .get('/api/v1/me/team-invitations')
        .set(await as('erin'))
        .expect(200)
    ).body;
    expect(inv.status).toBe('REVOKED');
  });
});

describe('TeamMembershipPort (bound by the teams module)', () => {
  test('isMember, isAdmin, membersOf, teamsOf', async () => {
    const port = getPort('teamMembership');
    expect(await port.isMember(DEMO_TEAM_IDS.nightOwls, DEMO_USER_IDS.bob)).toBe(true);
    expect(await port.isAdmin(DEMO_TEAM_IDS.nightOwls, DEMO_USER_IDS.bob)).toBe(false);
    expect(await port.membersOf(DEMO_TEAM_IDS.mapMakers)).toEqual([DEMO_USER_IDS.carol, DEMO_USER_IDS.dave]);
    expect(await port.teamsOf(DEMO_USER_IDS.alice)).toEqual([DEMO_TEAM_IDS.nightOwls]);
  });
});
