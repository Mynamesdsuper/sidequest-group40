import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { User } from '../../src/modules/users/models';
import { LOGIN_LIMIT } from '../../src/modules/auth/auth.rate-limits';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R01 (P1): POST /api/v1/auth/register and /api/v1/auth/login (module-contracts.md, "auth").
// The seed 01-users runs before every test: alice@sidequest.test / Password123!, etc.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const newUser = { email: 'new.player@example.com', password: 'Secret-pass-1', nickname: 'new_player' };

describe('POST /api/v1/auth/register', () => {
  test('201: creates a USER and returns { user, token } without private fields', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(newUser).expect(201);

    expect(Object.keys(res.body).sort()).toEqual(['token', 'user']);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      email: 'new.player@example.com',
      nickname: 'new_player',
      role: 'USER',
      avatarUrl: null,
    });
    const claims = jwt.decode(res.body.token) as Record<string, unknown>;
    expect(claims).toMatchObject({ sub: res.body.user.id, role: 'USER', tv: 0 });

    const stored = await User.findByPk(res.body.user.id);
    expect(stored!.passwordHash).not.toBe(newUser.password);
    expect(await bcrypt.compare(newUser.password, stored!.passwordHash)).toBe(true);
  });

  test('ignores a role sent by the client: the new account is always USER', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, role: 'ADMIN' })
      .expect(201);
    expect(res.body.user.role).toBe('USER');
    expect((await User.findByPk(res.body.user.id))!.role).toBe('USER');
  });

  test('409 EMAIL_TAKEN for an email already registered, whatever the case', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, email: 'ALICE@sidequest.test' })
      .expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('409 NICKNAME_TAKEN for a nickname already taken, whatever the case', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, nickname: 'Alice' })
      .expect(409);
    expect(res.body.error.code).toBe('NICKNAME_TAKEN');
  });

  test('400 VALIDATION_ERROR lists every wrong field', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', nickname: 'ab' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.details.fields).sort()).toEqual([
      'body.email',
      'body.nickname',
      'body.password',
    ]);
  });

  test('400 for a nickname with forbidden characters or a password over 72 bytes', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, nickname: 'bad-nick!', password: 'è'.repeat(37) })
      .expect(400);
    expect(Object.keys(res.body.error.details.fields).sort()).toEqual(['body.nickname', 'body.password']);
  });
});

describe('POST /api/v1/auth/login', () => {
  test('200: returns { user, token } for the right password; the email case does not matter', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'Alice@SideQuest.test', password: 'Password123!' })
      .expect(200);
    expect(res.body.user).toMatchObject({ nickname: 'alice', role: 'USER' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(jwt.decode(res.body.token)).toMatchObject({ sub: res.body.user.id, tv: 0 });
  });

  test('the token carries the current tokenVersion of the user', async () => {
    await User.update({ tokenVersion: 7 }, { where: { nickname: 'bob' } });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'bob@sidequest.test', password: 'Password123!' })
      .expect(200);
    expect(jwt.decode(res.body.token)).toMatchObject({ tv: 7 });
  });

  test('admin logs in with the ADMIN role', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@sidequest.test', password: 'Admin123!' })
      .expect(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  test('401 INVALID_CREDENTIALS: wrong password, unknown email and suspended account look the same', async () => {
    await User.update({ status: 'SUSPENDED' }, { where: { nickname: 'carol' } });
    const attempts = [
      { email: 'alice@sidequest.test', password: 'wrong-password' },
      { email: 'nobody@sidequest.test', password: 'Password123!' },
      { email: 'carol@sidequest.test', password: 'Password123!' }, // right password, suspended
    ];
    const bodies = [];
    for (const attempt of attempts) {
      const res = await request(app).post('/api/v1/auth/login').send(attempt).expect(401);
      bodies.push(res.body);
    }
    expect(bodies[0].error.code).toBe('INVALID_CREDENTIALS');
    expect(bodies[1]).toEqual(bodies[0]);
    expect(bodies[2]).toEqual(bodies[0]);
  });
});

describe('attempt limits (429 RATE_LIMITED)', () => {
  test(`login: after ${LOGIN_LIMIT.limit} failed attempts the next one is refused, even with the right password`, async () => {
    const fresh = createTestApp(); // new counters
    const wrong = { email: 'alice@sidequest.test', password: 'wrong-password' };
    for (let i = 0; i < LOGIN_LIMIT.limit; i++) {
      await request(fresh).post('/api/v1/auth/login').send(wrong).expect(401);
    }
    const res = await request(fresh)
      .post('/api/v1/auth/login')
      .send({ email: 'alice@sidequest.test', password: 'Password123!' })
      .expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  test('login: successful logins are not counted', async () => {
    const fresh = createTestApp();
    const right = { email: 'alice@sidequest.test', password: 'Password123!' };
    for (let i = 0; i < LOGIN_LIMIT.limit + 2; i++) {
      await request(fresh).post('/api/v1/auth/login').send(right).expect(200);
    }
  });
});
