import { DatabaseError, ForeignKeyConstraintError } from 'sequelize';
import { Notification } from '../../src/modules/notifications/models';
import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R06A (P2): the `Notifications` table enforces the frozen data model even if a service forgets a check.
// createTestApp() registers the models; the database is the real test database.
createTestApp();

beforeAll(migrateTestDb);
beforeEach(resetDb);
afterAll(closeDb);

const valid = {
  userId: DEMO_USER_IDS.alice,
  type: 'mission.accepted' as const,
  payload: { missionId: '00000000-0000-4000-8000-000000000201' },
};

describe('Notifications table', () => {
  test('stores a notification: database UUID, unread, payload kept as JSON', async () => {
    const created = await Notification.create(valid);
    const stored = await Notification.findByPk(created.id);

    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(stored?.readAt).toBeNull();
    expect(stored?.payload).toEqual(valid.payload);
  });

  test('refuses a type outside the list of realtime-events.md §4 (A-15)', async () => {
    await expect(Notification.create({ ...valid, type: 'fake.type' as never })).rejects.toBeInstanceOf(
      DatabaseError,
    );
  });

  test('refuses a user that does not exist (foreign key)', async () => {
    await expect(
      Notification.create({ ...valid, userId: '00000000-0000-4000-8000-999999999999' }),
    ).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  });

  test('the demo seed is idempotent: three notifications for alice and bob', async () => {
    expect(await Notification.count()).toBe(3);
  });
});
