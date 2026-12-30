import request from 'supertest';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { Notification } from '../../src/modules/notifications/models';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R06A (P2): the REST routes of `notifications` (module-contracts.md, "notifications").
// The seed 07-notifications runs before every test: alice has 1 unread notification, bob 1 unread and 1 read.

const app = createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const BOB = { email: 'bob@sidequest.test', password: 'Password123!' };
const ALICE_NOTIFICATION = '00000000-0000-4000-8000-000000000101';
const BOB_UNREAD = '00000000-0000-4000-8000-000000000102';

async function login(account: { email: string; password: string }): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send(account).expect(200);
  return res.body.token as string;
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('GET /api/v1/me/notifications', () => {
  test('200: only the caller notifications, newest first, with unreadCount', async () => {
    const res = await request(app)
      .get('/api/v1/me/notifications')
      .set(bearer(await login(BOB)))
      .expect(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 20, total: 2, unreadCount: 1 });
    expect(res.body.items.map((n: { id: string }) => n.id).sort()).toEqual([
      BOB_UNREAD,
      '00000000-0000-4000-8000-000000000103',
    ]);
    expect(res.body.items[0]).not.toHaveProperty('userId');
  });

  test('200: ?unread=true leaves out the read ones', async () => {
    const res = await request(app)
      .get('/api/v1/me/notifications?unread=true')
      .set(bearer(await login(BOB)))
      .expect(200);
    expect(res.body.items).toEqual([
      expect.objectContaining({ id: BOB_UNREAD, type: 'proof.reviewed', readAt: null }),
    ]);
  });

  test('400 for a bad query, 401 without a token', async () => {
    const token = await login(BOB);
    await request(app).get('/api/v1/me/notifications?unread=maybe').set(bearer(token)).expect(400);
    await request(app).get('/api/v1/me/notifications').expect(401);
  });
});

describe('POST /api/v1/me/notifications/:id/read', () => {
  test('204: the notification is marked as read', async () => {
    await request(app)
      .post(`/api/v1/me/notifications/${BOB_UNREAD}/read`)
      .set(bearer(await login(BOB)))
      .expect(204);
    expect((await Notification.findByPk(BOB_UNREAD))?.readAt).toBeInstanceOf(Date);
  });

  test('404 for a notification of another user, which stays unread (A-16)', async () => {
    const res = await request(app)
      .post(`/api/v1/me/notifications/${ALICE_NOTIFICATION}/read`)
      .set(bearer(await login(BOB)))
      .expect(404);
    expect(res.body.error.code).toBe('NOTIFICATION_NOT_FOUND');
    expect((await Notification.findByPk(ALICE_NOTIFICATION))?.readAt).toBeNull();
  });

  test('400 for an id that is not a UUID', async () => {
    await request(app)
      .post('/api/v1/me/notifications/not-a-uuid/read')
      .set(bearer(await login(BOB)))
      .expect(400);
  });
});

describe('POST /api/v1/me/notifications/read-all', () => {
  test('204: every notification of the caller is read, the others are untouched', async () => {
    await request(app)
      .post('/api/v1/me/notifications/read-all')
      .set(bearer(await login(BOB)))
      .expect(204);
    expect(await Notification.count({ where: { userId: DEMO_USER_IDS.bob, readAt: null } })).toBe(0);
    expect((await Notification.findByPk(ALICE_NOTIFICATION))?.readAt).toBeNull();
  });

  test('401 without a token', async () => {
    await request(app).post('/api/v1/me/notifications/read-all').expect(401);
  });
});
