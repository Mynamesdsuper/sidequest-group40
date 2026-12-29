import type { AppNotification } from './notifications.api';

/** What the list shows for a notification: one line of text and the page it leads to. */
export interface NotificationView {
  text: string;
  link: string;
}

// The payloads carry only IDs (realtime-events.md §4), so the texts are generic and the link does the rest.
// shortcut: links go to the list pages; point them to the detail pages when R02/R04/R09 add them.
export function describe(n: AppNotification): NotificationView {
  const p = n.payload;
  switch (n.type) {
    case 'mission.accepted':
      return { text: 'Someone accepted one of your missions', link: '/missions' };
    case 'participation.status.changed':
      return { text: `Your participation is now ${String(p['status'])}`, link: '/participations' };
    case 'proof.reviewed':
      return {
        text: p['verdict'] === 'APPROVED' ? 'Your proof was approved' : 'Your proof was rejected',
        link: '/participations',
      };
    case 'invitation.received':
      return { text: 'You were invited to a mission', link: '/invitations' };
    case 'invitation.responded':
      return {
        text: p['response'] === 'ACCEPTED' ? 'Your invitation was accepted' : 'Your invitation was declined',
        link: '/invitations',
      };
    case 'invitation.revoked':
      return { text: 'An invitation to a mission was withdrawn', link: '/invitations' };
    case 'waitlist.offered':
      return { text: 'A place is free for you: claim it before the offer expires', link: '/waitlist' };
    case 'waitlist.offer.expired':
      return { text: 'Your waiting list offer expired', link: '/waitlist' };
    case 'team.invitation.received':
      return { text: 'You are invited to a team', link: '/teams' };
    case 'team.member.joined':
      return { text: 'A new member joined your team!', link: `/teams/${String(p['teamId'])}` };
    case 'team.member.left':
      if (p['by'] === 'ADMIN')
        return { text: 'A member was removed from your team', link: `/teams/${String(p['teamId'])}` };
      return { text: 'A member has left your team', link: `/teams/${String(p['teamId'])}` };
    default:
      return { text: 'New notification', link: '/notifications' };
  }
}
