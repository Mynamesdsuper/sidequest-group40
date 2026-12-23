# Module `teams`

| | |
|---|---|
| Owner | P3 – Domenico Panaro |
| Requirements | R10 (done), R11, R12 |
| Status | R10: teams, membership, team invitations, `TeamMembershipPort` |

## Responsibility
Teams, membership and team invitations (R10), team participation wrapping the `participations` public API (R11), the progress event log and the live rooms (R12); binds `TeamMembershipPort`.

## Rules (A-19)
- A team name is trimmed, 3–30 characters, unique (case-insensitive) among active teams; a disbanded team frees its name.
- At most 6 active members; the creator is `TEAM_ADMIN`, everybody else `MEMBER`; one active admin per team.
- The admin invites by nickname; the invitee accepts or declines; the admin revokes a pending invitation. One invitation row per (team, invitee), reopened as `PENDING` by a new invitation (TI1), also for a former member.
- A member leaves; the admin must transfer the role first (`ADMIN_MUST_TRANSFER`), unless they are the last member: then the team is disbanded and its pending invitations become `REVOKED`. The admin removes members, never themself (`CANNOT_REMOVE_SELF`).
- Authorization in the services: a non-member gets 404 on everything about a team (A-16), a member who is not the admin gets 403 on admin actions, an invitation addressed to someone else is 404.
- Concurrency: every change of a team locks its `Team` row (`SELECT … FOR UPDATE`), always before the invitation row; invitation answers are conditional updates `WHERE status = 'PENDING'` (I1). Two accepts for the last place: one 200, one `409 TEAM_FULL`.

## Design
| Layer | Classes |
|---|---|
| Domain (pure, unit-tested) | `TeamName` (name rule), `TeamRoster` (A-19 membership rules), `TeamInvitationState` (state machine) |
| Services | `TeamService` (create, read, rename, leave, remove, transfer), `TeamInvitationService` (invite, list, accept, decline, revoke) |
| Repository | `TeamRepository`: the only code that queries `Teams`, `TeamMemberships`, `TeamInvitations` |
| Users | nicknames through the `users` public API (`findByNickname`, `getSummaries`), never the `Users` table |

## Public API (`index.ts`)
`isMember(teamId, userId)`, `isAdmin(teamId, userId)`, `membersOf(teamId)`. The same functions plus `teamsOf(userId)` are bound as `TeamMembershipPort`. Only active members of active teams count. Contract: `docs/design/module-contracts.md`.

## Events
- Emitted, after the commit: `team.invitation.created`, `team.invitation.responded` (ACCEPTED or DECLINED), `team.member.joined`, `team.member.left` (`by: SELF | ADMIN`). The notifications are produced by `notifications` (R06A, P2).
- Consumed: none yet.

## Deferred to R11/R12
- Accepting an invitation of a team with an active participation also re-checks the mission's `maxTeamSize` and A-20 (`MISSION_TEAM_FULL`, `ALREADY_PARTICIPATING`).
- A member who leaves is removed from the Socket.IO rooms of the team's participations.
- `TeamProgressEvents` table and the `/team-participations` endpoints.

## Layout
`index.ts` (register + public API) · `teams.routes.ts` · `teams.controller.ts` · `services/` · `domain/` (pure OOP classes) · `models/` · `dto/` · `teams.openapi.yaml`.
