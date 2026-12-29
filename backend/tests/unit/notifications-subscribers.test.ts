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
  isAdmin: async (teamId, userId) => teamId === TEAM && userId === BOB,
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

  test('participation.status.changed: the NEW status to every member of the team', async () => {
    await bus.publish('participation.status.changed', {
      ...ids,
      authorId: ALICE,
      participant: { type: 'TEAM', teamId: TEAM },
      from: 'ACTIVE',
      to: 'COMPLETED',
    });
    const payload = { ...ids, status: 'COMPLETED' };
    expect(sent).toEqual([
      { userId: BOB, type: 'participation.status.changed', payload },
      { userId: CAROL, type: 'participation.status.changed', payload },
    ]);
  });

  test('waitlist.offered / offer.expired: for a team, only the team admin', async () => {
    const participant = { type: 'TEAM' as const, teamId: TEAM };
    const offerExpiresAt = new Date('2026-12-25T10:00:00Z');
    await bus.publish('waitlist.offered', {
      entryId: 'w-id',
      missionId: 'm-id',
      participant,
      offerExpiresAt,
    });
    await bus.publish('waitlist.offer.expired', { entryId: 'w-id', missionId: 'm-id', participant });
    expect(sent).toEqual([
      {
        userId: BOB,
        type: 'waitlist.offered',
        payload: { entryId: 'w-id', missionId: 'm-id', offerExpiresAt: '2026-12-25T10:00:00.000Z' },
      },
      { userId: BOB, type: 'waitlist.offer.expired', payload: { entryId: 'w-id', missionId: 'm-id' } },
    ]);
  });

  test('waitlist.offered: a USER entry goes to that user', async () => {
    await bus.publish('waitlist.offered', {
      entryId: 'w-id',
      missionId: 'm-id',
      participant: { type: 'USER', userId: CAROL },
      offerExpiresAt: new Date('2026-12-25T10:00:00Z'),
    });
    expect(sent.map((n) => n.userId)).toEqual([CAROL]);
  });

  test('team.member.joined: the other members, not the one who joined', async () => {
    await bus.publish('team.member.joined', { teamId: TEAM, userId: CAROL });
    expect(sent).toEqual([
      { userId: BOB, type: 'team.member.joined', payload: { teamId: TEAM, userId: CAROL } },
    ]);
  });

  test('team.member.left: the remaining members, plus the removed user when the admin removed them', async () => {
    await bus.publish('team.member.left', { teamId: TEAM, userId: ALICE, by: 'SELF' });
    expect(sent.map((n) => n.userId)).toEqual([BOB, CAROL]);
    sent.length = 0;
    await bus.publish('team.member.left', { teamId: TEAM, userId: ALICE, by: 'ADMIN' });
    expect(sent.map((n) => n.userId)).toEqual([BOB, CAROL, ALICE]);
    expect(sent[0].payload).toEqual({ teamId: TEAM, userId: ALICE, by: 'ADMIN' });
  });
});
