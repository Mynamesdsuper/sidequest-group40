import express from 'express';
import request from 'supertest';
import { optionalAuth, requireAuth, requireRole } from '../../src/modules/auth';
import { TokenService } from '../../src/modules/auth/domain/token-service';
import { User } from '../../src/modules/users/models';
import { clock, OffsetClock } from '../../src/shared/clock';
import { getConfig } from '../../src/shared/config';
import { errorHandler } from '../../src/shared/errors';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R01 (P1): the authentication middleware exported by the `auth` module (decision 6 of S0-API) and
// POST /api/v1/auth/logout. The "probe" app uses the middleware exactly as the other modules will: imported
// from src/modules/auth (its index.ts).

const app = createTestApp(); // registers the modules, so the middleware are ready

const probe = express();
probe.get('/required', requireAuth, (_req, res) => res.json({ viewer: res.locals.viewer }));
probe.get('/optional', optionalAuth, (_req, res) => res.json({ viewer: res.locals.viewer }));
probe.get('/admin', requireAuth, requireRole('ADMIN'), (_req, res) => res.json({ ok: true }));
probe.use(errorHandler);

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterEach(() => (clock as OffsetClock).setOffset(0)); // the clock is shared by the whole test process
afterAll(closeDb);

async function login(email: string, password = 'Password123!'): Promise<{ token: string; id: string }> {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
  return { token: res.body.token, id: res.body.user.id };
}
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('requireAuth', () => {
  test('puts { id, role } of the logged-in user in res.locals.viewer', async () => {
    const alice = await login('alice@sidequest.test');
    const res = await request(probe).get('/required').set(bearer(alice.token)).expect(200);
    expect(res.body.viewer).toEqual({ id: alice.id, role: 'USER' });
  });

  test('401 UNAUTHORIZED without the Authorization header', async () => {
    const res = await request(probe).get('/required').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test.each(['Token abc', 'Bearer', 'Bearer not a token', 'Bearer abc.def.ghi'])(
    '401 INVALID_TOKEN for the header %p',
    async (header) => {
      const res = await request(probe).get('/required').set('Authorization', header).expect(401);
      expect(res.body.error.code).toBe('INVALID_TOKEN');
    },
  );

  test('401 after 2 hours: the token expires on the server clock (A-02)', async () => {
    const alice = await login('alice@sidequest.test');
    (clock as OffsetClock).setOffset(2 * 3600 + 1);
    const res = await request(probe).get('/required').set(bearer(alice.token)).expect(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  test('401 for a suspended user, even with a token issued before the suspension (A-04)', async () => {
    const dave = await login('dave@sidequest.test');
    await User.update({ status: 'SUSPENDED' }, { where: { id: dave.id } });
    await request(probe).get('/required').set(bearer(dave.token)).expect(401);
  });

  test('401 for a well-signed token of a user that does not exist', async () => {
    const config = getConfig();
    const forged = new TokenService(config.TOKEN_SECRET, '2h', clock).issue({
      id: '00000000-0000-4000-8000-0000000000ff',
      role: 'ADMIN',
      tokenVersion: 0,
    });
    await request(probe).get('/required').set(bearer(forged)).expect(401);
  });
});

describe('POST /api/v1/auth/logout (real server-side logout, A-02)', () => {
  test('204, then the same token is refused everywhere (E2E-01 at API level)', async () => {
    const alice = await login('alice@sidequest.test');
    await request(app).post('/api/v1/auth/logout').set(bearer(alice.token)).expect(204);

    const res = await request(probe).get('/required').set(bearer(alice.token)).expect(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
    await request(app).post('/api/v1/auth/logout').set(bearer(alice.token)).expect(401);
  });

  test('logs out every session of the user (other browsers too); a new login works', async () => {
    const browserA = await login('bob@sidequest.test');
    const browserB = await login('bob@sidequest.test');
    await request(app).post('/api/v1/auth/logout').set(bearer(browserA.token)).expect(204);
    await request(probe).get('/required').set(bearer(browserB.token)).expect(401);

    const again = await login('bob@sidequest.test');
    await request(probe).get('/required').set(bearer(again.token)).expect(200);
  });

  test('does not touch the other users', async () => {
    const alice = await login('alice@sidequest.test');
    const erin = await login('erin@sidequest.test');
    await request(app).post('/api/v1/auth/logout').set(bearer(alice.token)).expect(204);
    await request(probe).get('/required').set(bearer(erin.token)).expect(200);
  });

  test('401 without a token', async () => {
    await request(app).post('/api/v1/auth/logout').expect(401);
  });
});

describe('optionalAuth', () => {
  test('guest: viewer is null', async () => {
    const res = await request(probe).get('/optional').expect(200);
    expect(res.body.viewer).toBeNull();
  });

  test('logged in: viewer is set', async () => {
    const carol = await login('carol@sidequest.test');
    const res = await request(probe).get('/optional').set(bearer(carol.token)).expect(200);
    expect(res.body.viewer).toEqual({ id: carol.id, role: 'USER' });
  });

  test('a token that is no longer valid gives 401, not a silent guest', async () => {
    const carol = await login('carol@sidequest.test');
    await request(app).post('/api/v1/auth/logout').set(bearer(carol.token)).expect(204);
    await request(probe).get('/optional').set(bearer(carol.token)).expect(401);
  });
});

describe("requireRole('ADMIN')", () => {
  test('lets the admin through', async () => {
    const admin = await login('admin@sidequest.test', 'Admin123!');
    await request(probe).get('/admin').set(bearer(admin.token)).expect(200);
  });

  test('403 FORBIDDEN for a USER (authorization-negative case)', async () => {
    const alice = await login('alice@sidequest.test');
    const res = await request(probe).get('/admin').set(bearer(alice.token)).expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('the role is read from the database: a demoted admin loses access with the same token', async () => {
    const admin = await login('admin@sidequest.test', 'Admin123!');
    await User.update({ role: 'USER' }, { where: { id: admin.id } });
    await request(probe).get('/admin').set(bearer(admin.token)).expect(403);
  });

  test('401 (not 403) for a guest', async () => {
    await request(probe).get('/admin').expect(401);
  });
});
