import { DEMO_USER_IDS } from '../../src/db/seeds/01-users';
import { Notification } from '../../src/modules/notifications/models';
import { bindPort, getPort, resetPorts, type RealtimePort } from '../../src/shared/ports';
import { closeDb, createTestApp, migrateTestDb, resetDb } from '../helpers/test-app';

// R06A (P2): the real NotifierPort (realtime-events.md §4). The RealtimePort is a fake that records the pushes,
// so no Socket.IO server is needed.

createTestApp();

const pushes: { userId: string; event: string; payload: object }[] = [];
const fakeRealtime: RealtimePort = {
  emitToUser: (userId, event, payload) => {
    pushes.push({ userId, event, payload });
  },
  emitToRoom: () => {},
  joinRoom: () => {},
  leaveRoom: () => {},
};

beforeAll(migrateTestDb);
beforeEach(async () => {
  await resetDb();
  pushes.length = 0;
  bindPort('realtime', fakeRealtime);
});
afterAll(async () => {
  resetPorts();
  await closeDb();
});

const payload = { missionId: '00000000-0000-4000-8000-000000000201', verdict: 'APPROVED' };

describe('NotifierPort.notify', () => {
  test('stores the notification for the user, unread', async () => {
    await getPort('notifier').notify(DEMO_USER_IDS.carol, 'proof.reviewed', payload);
    const stored = await Notification.findAll({ where: { userId: DEMO_USER_IDS.carol } });
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ type: 'proof.reviewed', payload, readAt: null });
  });

  test('pushes notification:new to the user, with the same item as GET /me/notifications', async () => {
    await getPort('notifier').notify(DEMO_USER_IDS.carol, 'proof.reviewed', payload);
    const stored = await Notification.findOne({ where: { userId: DEMO_USER_IDS.carol } });
    expect(pushes).toEqual([
      {
        userId: DEMO_USER_IDS.carol,
        event: 'notification:new',
        payload: {
          id: stored!.id,
          type: 'proof.reviewed',
          payload,
          readAt: null,
          createdAt: stored!.createdAt.toISOString(),
        },
      },
    ]);
  });

  test('pushes nothing when the notification cannot be stored (unknown user)', async () => {
    await expect(
      getPort('notifier').notify('00000000-0000-4000-8000-999999999999', 'proof.reviewed', payload),
    ).rejects.toThrow();
    expect(pushes).toHaveLength(0);
  });
});
