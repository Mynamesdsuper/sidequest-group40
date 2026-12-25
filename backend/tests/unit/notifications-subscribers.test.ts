import { NotificationSubscribers } from '../../src/modules/notifications/services/notification-subscribers';
import { EventBus } from '../../src/shared/events';
import type { NotificationType, TeamMembershipPort } from '../../src/shared/ports';

// R06A (P2): domain events -> notifications (realtime-events.md §1 and §4). A private bus, a notify that records
// the calls and a fake team port: no database, no Socket.IO.

const ALICE = 'alice-id';
const BOB = 'bob-id';
const CAROL = 'carol-id';
const TEAM = 'team-id';

const fakeTeams: TeamMembershipPort = {
  isMember: async () => false,
  isAdmin: async () => false,
  membersOf: async (teamId) => (teamId === TEAM ? [BOB, CAROL] : []),
  teamsOf: async () => [],
};

let sent: { userId: string; type: NotificationType; payload: object }[];
let bus: EventBus;
let subscribers: NotificationSubscribers;

beforeEach(() => {
  sent = [];
  bus = new EventBus();
  subscribers = new NotificationSubscribers(
    async (userId, type, payload) => {
      sent.push({ userId, type, payload });
    },
    () => fakeTeams,
  );
  subscribers.subscribe(bus);
});

const ids = { participationId: 'p-id', missionId: 'm-id' };

describe('recipientsOf', () => {
  test('a USER participant: only that user', async () => {
    expect(await subscribers.recipientsOf({ type: 'USER', userId: BOB })).toEqual([BOB]);
  });

  test('a TEAM participant: the current members of the team', async () => {
    expect(await subscribers.recipientsOf({ type: 'TEAM', teamId: TEAM })).toEqual([BOB, CAROL]);
  });
});

describe('domain events -> notifications', () => {
  test('participation.accepted: mission.accepted to the author', async () => {
    const participant = { type: 'USER' as const, userId: BOB };
    await bus.publish('participation.accepted', {
      ...ids,
      authorId: ALICE,
      participant,
      attemptNo: 1,
      deadlineAt: null,
    });
    expect(sent).toEqual([{ userId: ALICE, type: 'mission.accepted', payload: { ...ids, participant } }]);
  });

  test('participation.objective.reviewed: proof.reviewed to every member of the team', async () => {
    await bus.publish('participation.objective.reviewed', {
      ...ids,
      participant: { type: 'TEAM', teamId: TEAM },
      objectiveId: 'o-id',
      verdict: 'APPROVED',
    });
    const payload = { ...ids, objectiveId: 'o-id', verdict: 'APPROVED' };
    expect(sent).toEqual([
      { userId: BOB, type: 'proof.reviewed', payload },
      { userId: CAROL, type: 'proof.reviewed', payload },
    ]);
  });

  test('invitation.created / responded / revoked: to the invitee, the inviter, the invitee', async () => {
    const inv = { invitationId: 'i-id', missionId: 'm-id', inviterId: ALICE, inviteeId: BOB };
    await bus.publish('invitation.created', inv);
    await bus.publish('invitation.responded', { ...inv, response: 'ACCEPTED' });
    await bus.publish('invitation.revoked', inv);
    expect(sent).toEqual([
      { userId: BOB, type: 'invitation.received', payload: { invitationId: 'i-id', missionId: 'm-id' } },
      {
        userId: ALICE,
        type: 'invitation.responded',
        payload: { invitationId: 'i-id', missionId: 'm-id', inviteeId: BOB, response: 'ACCEPTED' },
      },
      { userId: BOB, type: 'invitation.revoked', payload: { invitationId: 'i-id', missionId: 'm-id' } },
    ]);
  });

  test('team.invitation.created: team.invitation.received to the invitee', async () => {
    await bus.publish('team.invitation.created', {
      invitationId: 'ti-id',
      teamId: TEAM,
      inviterId: ALICE,
      inviteeId: CAROL,
    });
    expect(sent).toEqual([
      { userId: CAROL, type: 'team.invitation.received', payload: { invitationId: 'ti-id', teamId: TEAM } },
    ]);
  });
});
