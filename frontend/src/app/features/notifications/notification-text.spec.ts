import { describe as describeNotification } from './notification-text';
import type { AppNotification, NotificationType } from './notifications.api';

const n = (type: NotificationType, payload: Record<string, unknown> = {}): AppNotification => ({
  id: 'n-1',
  type,
  payload,
  readAt: null,
  createdAt: '2026-12-27T10:00:00.000Z',
});

describe('notification text', () => {
  it('uses the facts of the payload', () => {
    expect(describeNotification(n('proof.reviewed', { verdict: 'REJECTED' })).text).toBe(
      'Your proof was rejected',
    );
    expect(describeNotification(n('participation.status.changed', { status: 'COMPLETED' })).text).toBe(
      'Your participation is now COMPLETED',
    );
  });

  it('team types link to the team page, or to /teams for an invitation', () => {
    expect(describeNotification(n('team.invitation.received', { teamId: 't-1' })).link).toBe('/teams');
    expect(describeNotification(n('team.member.joined', { teamId: 't-1', userId: 'u' })).link).toBe(
      '/teams/t-1',
    );
    expect(describeNotification(n('team.member.left', { teamId: 't-1', userId: 'u', by: 'SELF' })).link).toBe(
      '/teams/t-1',
    );
  });

  it('a member removed by the admin reads differently from one who left', () => {
    const left = describeNotification(n('team.member.left', { teamId: 't-1', by: 'SELF' })).text;
    const removed = describeNotification(n('team.member.left', { teamId: 't-1', by: 'ADMIN' })).text;
    expect(left).not.toBe(removed);
  });

  it('every one of the 11 types has its own text', () => {
    const types: NotificationType[] = [
      'mission.accepted',
      'participation.status.changed',
      'proof.reviewed',
      'invitation.received',
      'invitation.responded',
      'invitation.revoked',
      'waitlist.offered',
      'waitlist.offer.expired',
      'team.invitation.received',
      'team.member.joined',
      'team.member.left',
    ];
    for (const type of types) expect(describeNotification(n(type)).text).not.toBe('New notification');
  });
});
