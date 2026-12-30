# Module `notifications`

| | |
|---|---|
| Owner | P2 – Matteo Marino |
| Requirements | R06 |
| Status | R06A done: persistence, REST, Socket.IO gateway, NotifierPort and RealtimePort, subscribers, bell and page. R06B (notification history in the personal area) to do |

## Responsibility
Notification persistence and REST, the Socket.IO gateway with the JWT handshake; binds the real `NotifierPort` and `RealtimePort`.

## Public API (`index.ts`)
None: other modules notify through `NotifierPort` and push live events through `RealtimePort`. Contract: `docs/design/module-contracts.md`.

## Events
- Emitted: none.
- Consumed (`services/notification-subscribers.ts`): `participation.accepted`, `participation.objective.reviewed`, `participation.status.changed`, `waitlist.offered`, `waitlist.offer.expired`, `invitation.created`, `invitation.responded`, `invitation.revoked`, `team.invitation.created`, `team.member.joined`, `team.member.left` (each becomes the notification of `docs/api/realtime-events.md` §4); `user.sessions.revoked` disconnects the user's sockets.

## Layout
`index.ts` (register + wiring) · `notifications.routes.ts` · `notifications.controller.ts` · `services/` (`notification.repository.ts`, `notification.service.ts`, `socket-gateway.ts`, `notification-subscribers.ts`) · `models/` · `dto/` · `notifications.openapi.yaml`.
