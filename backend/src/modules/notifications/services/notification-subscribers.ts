import type { EventBus, Participant } from '../../../shared/events';
import type { NotificationType, TeamMembershipPort } from '../../../shared/ports';

type Notify = (userId: string, type: NotificationType, payload: object) => Promise<void>;

/**
 * Observer: turns the domain events of the other modules into notifications (realtime-events.md §1 and §4).
 * Each payload carries only IDs and small facts, never objective content (A-07).
 */
export class NotificationSubscribers {
  constructor(
    private readonly notify: Notify,
    // Read at every call: `teams` binds the real port when it registers, after this module.
    private readonly teams: () => TeamMembershipPort,
  ) {}

  subscribe(bus: EventBus): void {
    bus.subscribe('participation.accepted', ({ missionId, participationId, authorId, participant }) =>
      this.notify(authorId, 'mission.accepted', { missionId, participationId, participant }),
    );

    bus.subscribe('participation.objective.reviewed', async (event) => {
      const recipients = await this.recipientsOf(event.participant);
      for (const userId of recipients) {
        await this.notify(userId, 'proof.reviewed', {
          missionId: event.missionId,
          participationId: event.participationId,
          objectiveId: event.objectiveId,
          verdict: event.verdict,
        });
      }
    });

    bus.subscribe('participation.status.changed', async (event) => {
      const recipients = await this.recipientsOf(event.participant);
      for (const userId of recipients) {
          await this.notify(userId, 'participation.status.changed', {
          missionId: event.missionId,
          participationId: event.participationId,
          status: event.to,
        });
      }
    });

    // For a team, a waitlist offer goes only to the team admin, who is the one who can claim it (§4).
    bus.subscribe('waitlist.offered', async ({ entryId, missionId, participant, offerExpiresAt }) => {
      for (const userId of await this.waitlistRecipientsOf(participant)) {
        await this.notify(userId, 'waitlist.offered', {
          entryId,
          missionId,
          offerExpiresAt: offerExpiresAt.toISOString(),
        });
      }
    });
    bus.subscribe('waitlist.offer.expired', async ({ entryId, missionId, participant }) => {
      for (const userId of await this.waitlistRecipientsOf(participant)) {
        await this.notify(userId, 'waitlist.offer.expired', { entryId, missionId });
      }
    });

    bus.subscribe('invitation.created', ({ invitationId, missionId, inviteeId }) =>
      this.notify(inviteeId, 'invitation.received', { invitationId, missionId }),
    );
    bus.subscribe('invitation.responded', ({ invitationId, missionId, inviterId, inviteeId, response }) =>
      this.notify(inviterId, 'invitation.responded', { invitationId, missionId, inviteeId, response }),
    );
    bus.subscribe('invitation.revoked', ({ invitationId, missionId, inviteeId }) =>
      this.notify(inviteeId, 'invitation.revoked', { invitationId, missionId }),
    );
    bus.subscribe('team.invitation.created', ({ invitationId, teamId, inviteeId }) =>
      this.notify(inviteeId, 'team.invitation.received', { invitationId, teamId }),
    );

    // Published after the commit: membersOf already includes the new member, so the new member is left out.
    bus.subscribe('team.member.joined', async ({ teamId, userId }) => {
      const others = (await this.teams().membersOf(teamId)).filter((id) => id !== userId);
      for (const memberId of others) await this.notify(memberId, 'team.member.joined', { teamId, userId });
    });
    // membersOf no longer includes who left; a user removed by the admin is told too.
    bus.subscribe('team.member.left', async ({ teamId, userId, by }) => {
      const recipients = await this.teams().membersOf(teamId);
      if (by === 'ADMIN') recipients.push(userId);
      for (const memberId of recipients)
        await this.notify(memberId, 'team.member.left', { teamId, userId, by });
    });
  }

  /** Who gets the notification of a participant: the user, or the current members of the team (decision 5b). */
  async recipientsOf(participant: Participant): Promise<string[]> {
    if (participant.type === 'USER') {
      return [participant.userId];
    }
    return await this.teams().membersOf(participant.teamId);
  }

  private async waitlistRecipientsOf(participant: Participant): Promise<string[]> {
    if (participant.type === 'USER') return [participant.userId];
    const teams = this.teams();
    const members = await teams.membersOf(participant.teamId);
    const isAdmin = await Promise.all(members.map((id) => teams.isAdmin(participant.teamId, id)));
    return members.filter((_, i) => isAdmin[i]);
  }
}
