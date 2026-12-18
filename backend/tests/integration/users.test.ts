import bcrypt from 'bcryptjs';
import request from 'supertest';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import * as users from '../../src/modules/users';
import { User } from '../../src/modules/users/models';
import { eventBus } from '../../src/shared/events';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R01 (P1), part 2: own profile, password change, public profile, admin functions and the public API of
// `users` (module-contracts.md, "users"). The seed 01-users runs before every test.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const ALICE = { email: 'alice@sidequest.test', password: 'Password123!' };
const BOB = { email: 'bob@sidequest.test', password: 'Password123!' };
const ADMIN = { email: 'admin@sidequest.test', password: 'Admin123!' };

async function login(account: { email: string; password: string }): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send(account).expect(200);
  return res.body.token as string;
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('GET /api/v1/me', () => {
  test('200: the private profile of the caller, without password hash or tokenVersion', async () => {
    const res = await request(app)
      .get('/api/v1/me')
      .set(bearer(await login(ALICE)))
      .expect(200);
    expect(res.body).toEqual({
      id: DEMO_USER_IDS.alice,
      email: 'alice@sidequest.test',
      nickname: 'alice',
      fullName: null,
      bio: null,
      city: 'Napoli',
      avatarUrl: null,
      role: 'USER',
      totalPoints: 0,
      memberSince: '2026-11-23T09:00:00.000Z',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tokenVersion|\$2[aby]\$/);
  });

  test('401 without a token', async () => {
    const res = await request(app).get('/api/v1/me').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('PATCH /api/v1/me', () => {
  test('200: updates the profile; "" clears a field', async () => {
    const token = await login(ALICE);
    const res = await request(app)
      .patch('/api/v1/me')
      .set(bearer(token))
      .send({ nickname: 'Alice_2', city: ' Pozzuoli ', bio: '', avatarUrl: 'https://img.example.com/a.png' })
      .expect(200);
    expect(res.body).toMatchObject({
      nickname: 'Alice_2',
      city: 'Pozzuoli',
      bio: null,
      avatarUrl: 'https://img.example.com/a.png',
    });
    expect((await User.findByPk(DEMO_USER_IDS.alice))!.nickname).toBe('Alice_2');
  });

  test('ignores role, status, email and id sent by the client', async () => {
    const token = await login(ALICE);
    await request(app)
      .patch('/api/v1/me')
      .set(bearer(token))
      .send({
        role: 'ADMIN',
        status: 'SUSPENDED',
        email: 'x@example.com',
        id: DEMO_USER_IDS.bob,
        city: 'Roma',
      })
      .expect(200);
    const alice = (await User.findByPk(DEMO_USER_IDS.alice))!;
    expect(alice).toMatchObject({
      role: 'USER',
      status: 'ACTIVE',
      email: 'alice@sidequest.test',
      city: 'Roma',
    });
    expect((await User.findByPk(DEMO_USER_IDS.bob))!.city).not.toBe('Roma');
  });

  test('409 NICKNAME_TAKEN for a nickname of another user, whatever the case', async () => {
    const res = await request(app)
      .patch('/api/v1/me')
      .set(bearer(await login(ALICE)))
      .send({ nickname: 'BOB' })
      .expect(409);
    expect(res.body.error.code).toBe('NICKNAME_TAKEN');
  });

  test('400 for a nickname with wrong characters and a javascript: avatar', async () => {
    const res = await request(app)
      .patch('/api/v1/me')
      .set(bearer(await login(ALICE)))
      .send({ nickname: 'bad name', avatarUrl: 'javascript:alert(1)' })
      .expect(400);
    expect(Object.keys(res.body.error.details.fields).sort()).toEqual(['body.avatarUrl', 'body.nickname']);
  });

  test('401 without a token', async () => {
    await request(app).patch('/api/v1/me').send({ city: 'Roma' }).expect(401);
  });
});

describe('PUT /api/v1/me/password', () => {
  test('204: changes the password and logs out every session (A-02)', async () => {
    const token = await login(ALICE);
    const otherDevice = await login(ALICE);
    await request(app)
      .put('/api/v1/me/password')
      .set(bearer(token))
      .send({ currentPassword: ALICE.password, newPassword: 'Brand-new-pass-9' })
      .expect(204);

    await request(app).get('/api/v1/me').set(bearer(token)).expect(401);
    await request(app).get('/api/v1/me').set(bearer(otherDevice)).expect(401);
    await request(app).post('/api/v1/auth/login').send(ALICE).expect(401);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ALICE.email, password: 'Brand-new-pass-9' })
      .expect(200);
    expect(
      await bcrypt.compare('Brand-new-pass-9', (await User.findByPk(DEMO_USER_IDS.alice))!.passwordHash),
    ).toBe(true);
  });

  test('401 INVALID_CREDENTIALS for a wrong current password; nothing changes', async () => {
    const token = await login(ALICE);
    const res = await request(app)
      .put('/api/v1/me/password')
      .set(bearer(token))
      .send({ currentPassword: 'wrong-one', newPassword: 'Brand-new-pass-9' })
      .expect(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    await request(app).get('/api/v1/me').set(bearer(token)).expect(200);
  });

  test('400 for a new password that breaks the policy (more than 72 bytes)', async () => {
    const res = await request(app)
      .put('/api/v1/me/password')
      .set(bearer(await login(ALICE)))
      .send({ currentPassword: ALICE.password, newPassword: 'é'.repeat(40) })
      .expect(400);
    expect(res.body.error.details.fields['body.newPassword']).toMatch(/72 bytes/);
  });

  test('401 without a token', async () => {
    await request(app)
      .put('/api/v1/me/password')
      .send({ currentPassword: ALICE.password, newPassword: 'Brand-new-pass-9' })
      .expect(401);
  });
});

describe('GET /api/v1/users/{id} (public profile, A-03)', () => {
  test('200 for a guest: public fields only, no email or full name', async () => {
    const res = await request(app).get(`/api/v1/users/${DEMO_USER_IDS.alice}`).expect(200);
    expect(Object.keys(res.body).sort()).toEqual(
      ['avatarUrl', 'bio', 'city', 'id', 'memberSince', 'nickname', 'totalPoints'].sort(),
    );
    expect(res.body).toMatchObject({ id: DEMO_USER_IDS.alice, nickname: 'alice', totalPoints: 0 });
  });

  test('another user does not see the private fields either', async () => {
    const res = await request(app)
      .get(`/api/v1/users/${DEMO_USER_IDS.alice}`)
      .set(bearer(await login(BOB)))
      .expect(200);
    expect(res.body.email).toBeUndefined();
    expect(res.body.fullName).toBeUndefined();
  });

  test('the user themself and an admin also see email and full name', async () => {
    for (const account of [ALICE, ADMIN]) {
      const res = await request(app)
        .get(`/api/v1/users/${DEMO_USER_IDS.alice}`)
        .set(bearer(await login(account)))
        .expect(200);
      expect(res.body.email).toBe('alice@sidequest.test');
      expect(res.body).toHaveProperty('fullName');
    }
  });

  test('404 for an unknown id, 400 for an id that is not a UUID', async () => {
    await request(app).get('/api/v1/users/00000000-0000-4000-8000-0000000000ff').expect(404);
    const res = await request(app).get('/api/v1/users/not-a-uuid').expect(400);
    expect(res.body.error.details.fields).toHaveProperty(['params.id']);
  });
});

describe('GET /api/v1/users (admin list)', () => {
  test('200: a page of users (newest first, then by nickname) with email, role and status', async () => {
    const res = await request(app)
      .get('/api/v1/users?pageSize=2')
      .set(bearer(await login(ADMIN)))
      .expect(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 2, total: 6 });
    // Every demo account has the same createdAt, so the nickname decides the order.
    expect(res.body.items.map((u: { nickname: string }) => u.nickname)).toEqual(['admin', 'alice']);
    expect(Object.keys(res.body.items[0]).sort()).toEqual(
      ['avatarUrl', 'email', 'fullName', 'id', 'memberSince', 'nickname', 'role', 'status'].sort(),
    );
  });

  test('q searches nickname and email, case-insensitive; % is a plain character', async () => {
    const token = await login(ADMIN);
    const byNick = await request(app).get('/api/v1/users?q=ALI').set(bearer(token)).expect(200);
    expect(byNick.body.items.map((u: { nickname: string }) => u.nickname)).toEqual(['alice']);
    const wildcard = await request(app).get('/api/v1/users?q=%25').set(bearer(token)).expect(200);
    expect(wildcard.body.total).toBe(0);
  });

  test('status filter', async () => {
    const token = await login(ADMIN);
    await User.update({ status: 'SUSPENDED' }, { where: { id: DEMO_USER_IDS.bob } });
    const res = await request(app).get('/api/v1/users?status=SUSPENDED').set(bearer(token)).expect(200);
    expect(res.body.items.map((u: { id: string }) => u.id)).toEqual([DEMO_USER_IDS.bob]);
  });

  test('403 for a USER, 401 for a guest', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set(bearer(await login(ALICE)))
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    await request(app).get('/api/v1/users').expect(401);
  });
});

describe('PATCH /api/v1/users/{id}/status (A-04)', () => {
  test('suspension: the user is logged out at once and cannot log in; reactivation lets them back', async () => {
    const adminToken = await login(ADMIN);
    const aliceToken = await login(ALICE);

    const res = await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/status`)
      .set(bearer(adminToken))
      .send({ status: 'SUSPENDED' })
      .expect(200);
    expect(res.body).toMatchObject({ id: DEMO_USER_IDS.alice, status: 'SUSPENDED' });
    await request(app).get('/api/v1/me').set(bearer(aliceToken)).expect(401);
    await request(app).post('/api/v1/auth/login').send(ALICE).expect(401);

    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/status`)
      .set(bearer(adminToken))
      .send({ status: 'ACTIVE' })
      .expect(200);
    await request(app).post('/api/v1/auth/login').send(ALICE).expect(200);
  });

  test('suspending twice does not change tokenVersion again', async () => {
    const adminToken = await login(ADMIN);
    for (let i = 0; i < 2; i++) {
      await request(app)
        .patch(`/api/v1/users/${DEMO_USER_IDS.bob}/status`)
        .set(bearer(adminToken))
        .send({ status: 'SUSPENDED' })
        .expect(200);
    }
    expect((await User.findByPk(DEMO_USER_IDS.bob))!.tokenVersion).toBe(1);
  });

  test('409 CANNOT_CHANGE_SELF for the admin themself', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.admin}/status`)
      .set(bearer(await login(ADMIN)))
      .send({ status: 'SUSPENDED' })
      .expect(409);
    expect(res.body.error.code).toBe('CANNOT_CHANGE_SELF');
  });

  test('404 for an unknown user, 400 for a wrong status', async () => {
    const token = await login(ADMIN);
    await request(app)
      .patch('/api/v1/users/00000000-0000-4000-8000-0000000000ff/status')
      .set(bearer(token))
      .send({ status: 'SUSPENDED' })
      .expect(404);
    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.bob}/status`)
      .set(bearer(token))
      .send({ status: 'BANNED' })
      .expect(400);
  });

  test('403 for a USER: nothing changes', async () => {
    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.bob}/status`)
      .set(bearer(await login(ALICE)))
      .send({ status: 'SUSPENDED' })
      .expect(403);
    expect((await User.findByPk(DEMO_USER_IDS.bob))!.status).toBe('ACTIVE');
  });
});

describe('PATCH /api/v1/users/{id}/role (A-04)', () => {
  test('promotion works from the next request, with the same token of the promoted user', async () => {
    const aliceToken = await login(ALICE);
    await request(app).get('/api/v1/users').set(bearer(aliceToken)).expect(403);

    const res = await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/role`)
      .set(bearer(await login(ADMIN)))
      .send({ role: 'ADMIN' })
      .expect(200);
    expect(res.body.role).toBe('ADMIN');
    await request(app).get('/api/v1/users').set(bearer(aliceToken)).expect(200);
  });

  test('a demoted admin loses the admin routes at once', async () => {
    await User.update({ role: 'ADMIN' }, { where: { id: DEMO_USER_IDS.alice } });
    const aliceToken = await login(ALICE);
    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/role`)
      .set(bearer(await login(ADMIN)))
      .send({ role: 'USER' })
      .expect(200);
    await request(app).get('/api/v1/users').set(bearer(aliceToken)).expect(403);
  });

  test('409 CANNOT_CHANGE_SELF, 403 for a USER', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.admin}/role`)
      .set(bearer(await login(ADMIN)))
      .send({ role: 'USER' })
      .expect(409);
    expect(res.body.error.code).toBe('CANNOT_CHANGE_SELF');
    await request(app)
      .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/role`)
      .set(bearer(await login(ALICE)))
      .send({ role: 'ADMIN' })
      .expect(403);
  });
});

describe('public API of the users module', () => {
  test('getPublicProfile never returns email or full name; 404 for an unknown id', async () => {
    const profile = await users.getPublicProfile(DEMO_USER_IDS.alice);
    expect(profile.nickname).toBe('alice');
    expect(profile).not.toHaveProperty('email');
    expect(profile).not.toHaveProperty('fullName');
    await expect(users.getPublicProfile('00000000-0000-4000-8000-0000000000ff')).rejects.toMatchObject({
      status: 404,
    });
  });

  test('findByNickname is case-insensitive and returns a summary', async () => {
    expect(await users.findByNickname('ALICE')).toEqual({
      id: DEMO_USER_IDS.alice,
      nickname: 'alice',
      avatarUrl: null,
    });
    expect(await users.findByNickname('nobody_here')).toBeNull();
  });

  test('getSummaries maps the known ids and leaves out the unknown ones', async () => {
    const map = await users.getSummaries([
      DEMO_USER_IDS.alice,
      DEMO_USER_IDS.bob,
      DEMO_USER_IDS.alice,
      '00000000-0000-4000-8000-0000000000ff',
    ]);
    expect([...map.keys()].sort()).toEqual([DEMO_USER_IDS.alice, DEMO_USER_IDS.bob].sort());
    expect(map.get(DEMO_USER_IDS.bob)!.nickname).toBe('bob');
    expect(await users.getSummaries([])).toEqual(new Map());
  });
});

describe('domain event user.registered', () => {
  test('is published with the new user id after register', async () => {
    const seen: string[] = [];
    const unsubscribe = eventBus.subscribe('user.registered', ({ userId }) => {
      seen.push(userId);
    });
    try {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: 'event.test@example.com', password: 'Secret-pass-1', nickname: 'event_test' })
        .expect(201);
      expect(seen).toEqual([res.body.user.id]);
    } finally {
      unsubscribe();
    }
  });
});
