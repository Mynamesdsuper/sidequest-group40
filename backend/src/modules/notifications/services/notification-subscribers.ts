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
  }

  /** Who gets the notification of a participant: the user, or the current members of the team (decision 5b). */
  async recipientsOf(participant: Participant): Promise<string[]> {
    if (participant.type === 'USER') {
      return [participant.userId];
    }
    return await this.teams().membersOf(participant.teamId);
  }
}
