import request from 'supertest';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import * as auth from '../../src/modules/auth';
import { User } from '../../src/modules/users/models';
import { eventBus, type DomainEvents } from '../../src/shared/events';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// Contract-change #98 (P1, for R06A of P2):
// - auth.authenticateToken(token): the requireAuth check for a token that does not come from an HTTP header
//   (the Socket.IO handshake);
// - the domain event user.sessions.revoked, published by `users` after every tokenVersion increment.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const ALICE = { email: 'alice@sidequest.test', password: 'Password123!' };
const ADMIN = { email: 'admin@sidequest.test', password: 'Admin123!' };

async function login(account: { email: string; password: string }): Promise<string> {
  return (await request(app).post('/api/v1/auth/login').send(account).expect(200)).body.token as string;
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Records the user.sessions.revoked events published while `action` runs. */
async function revokedDuring(
  action: () => Promise<unknown>,
): Promise<DomainEvents['user.sessions.revoked'][]> {
  const seen: DomainEvents['user.sessions.revoked'][] = [];
  const unsubscribe = eventBus.subscribe('user.sessions.revoked', (payload) => {
    seen.push(payload);
  });
  try {
    await action();
  } finally {
    unsubscribe();
  }
  return seen;
}

describe('auth.authenticateToken', () => {
  test('a valid token gives the Viewer, with the role read from the database', async () => {
    const token = await login(ALICE);
    await expect(auth.authenticateToken(token)).resolves.toEqual({ id: DEMO_USER_IDS.alice, role: 'USER' });

    await User.update({ role: 'ADMIN' }, { where: { id: DEMO_USER_IDS.alice } });
    await expect(auth.authenticateToken(token)).resolves.toEqual({ id: DEMO_USER_IDS.alice, role: 'ADMIN' });
  });

  test('401 INVALID_TOKEN for a forged token', async () => {
    await expect(auth.authenticateToken('not.a.jwt')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_TOKEN',
    });
  });

  test('401 INVALID_TOKEN after logout, exactly like requireAuth', async () => {
    const token = await login(ALICE);
    await request(app).post('/api/v1/auth/logout').set(bearer(token)).expect(204);
    await expect(auth.authenticateToken(token)).rejects.toMatchObject({ status: 401, code: 'INVALID_TOKEN' });
  });

  test('401 INVALID_TOKEN for a suspended user', async () => {
    const token = await login(ALICE);
    await User.update({ status: 'SUSPENDED' }, { where: { id: DEMO_USER_IDS.alice } });
    await expect(auth.authenticateToken(token)).rejects.toMatchObject({ status: 401, code: 'INVALID_TOKEN' });
  });
});

describe('domain event user.sessions.revoked', () => {
  test('LOGOUT after POST /auth/logout', async () => {
    const token = await login(ALICE);
    const events = await revokedDuring(() =>
      request(app).post('/api/v1/auth/logout').set(bearer(token)).expect(204),
    );
    expect(events).toEqual([{ userId: DEMO_USER_IDS.alice, reason: 'LOGOUT' }]);
  });

  test('PASSWORD_CHANGED after PUT /me/password; nothing when the current password is wrong', async () => {
    const token = await login(ALICE);
    const wrong = await revokedDuring(() =>
      request(app)
        .put('/api/v1/me/password')
        .set(bearer(token))
        .send({ currentPassword: 'wrong-one', newPassword: 'Brand-new-pass-9' })
        .expect(401),
    );
    expect(wrong).toEqual([]);

    const changed = await revokedDuring(() =>
      request(app)
        .put('/api/v1/me/password')
        .set(bearer(token))
        .send({ currentPassword: ALICE.password, newPassword: 'Brand-new-pass-9' })
        .expect(204),
    );
    expect(changed).toEqual([{ userId: DEMO_USER_IDS.alice, reason: 'PASSWORD_CHANGED' }]);
  });

  test('SUSPENDED once when an admin suspends; nothing on a second suspension or on reactivation', async () => {
    const adminToken = await login(ADMIN);
    const setStatus = (status: string) =>
      request(app)
        .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/status`)
        .set(bearer(adminToken))
        .send({ status })
        .expect(200);

    expect(await revokedDuring(() => setStatus('SUSPENDED'))).toEqual([
      { userId: DEMO_USER_IDS.alice, reason: 'SUSPENDED' },
    ]);
    expect(await revokedDuring(() => setStatus('SUSPENDED'))).toEqual([]);
    expect(await revokedDuring(() => setStatus('ACTIVE'))).toEqual([]);
  });

  test('concurrent suspensions of the same user: one event and one tokenVersion increment (one UPDATE)', async () => {
    const adminToken = await login(ADMIN);
    const before = (await User.findByPk(DEMO_USER_IDS.alice))!.tokenVersion;
    const suspend = () =>
      request(app)
        .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/status`)
        .set(bearer(adminToken))
        .send({ status: 'SUSPENDED' })
        .expect(200);

    const events = await revokedDuring(() => Promise.all([1, 2, 3, 4, 5].map(suspend)));

    expect(events).toEqual([{ userId: DEMO_USER_IDS.alice, reason: 'SUSPENDED' }]);
    const after = (await User.findByPk(DEMO_USER_IDS.alice))!;
    expect(after.status).toBe('SUSPENDED');
    expect(after.tokenVersion).toBe(before + 1);
  });

  test('nothing for a role change (the role is read from the database at every request)', async () => {
    const adminToken = await login(ADMIN);
    const events = await revokedDuring(() =>
      request(app)
        .patch(`/api/v1/users/${DEMO_USER_IDS.alice}/role`)
        .set(bearer(adminToken))
        .send({ role: 'ADMIN' })
        .expect(200),
    );
    expect(events).toEqual([]);
  });

  test('the event comes after the write: a subscriber already sees the new tokenVersion', async () => {
    const token = await login(ALICE);
    let versionSeen = -1;
    const unsubscribe = eventBus.subscribe('user.sessions.revoked', async ({ userId }) => {
      versionSeen = (await User.findByPk(userId))!.tokenVersion;
    });
    try {
      await request(app).post('/api/v1/auth/logout').set(bearer(token)).expect(204);
    } finally {
      unsubscribe();
    }
    expect(versionSeen).toBe(1);
  });
});
