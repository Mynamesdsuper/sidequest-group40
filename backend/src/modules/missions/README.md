# Module `missions`

| | |
|---|---|
| Owner | P1 – Vincenzo Pio Lubrano |
| Requirements | R02, R03, R07 |
| Status | R02-BE done (model, lifecycle, REST API, seeds); R07 done (allow-list, `MissionAccessPort`); search (R03) to do |

## Responsibility
Missions, objectives, categories, publication, search and map data; the `MissionAccess` allow-list and the access policy (binds `MissionAccessPort` in R07).

## Public API (`index.ts`)
Contract: `docs/design/module-contracts.md`, "missions".
- `getMissionForParticipation(missionId, { transaction?, lock? }): Promise<MissionInternal>`: decision 1. It returns the objectives in order **with `answerHash`**, inside the caller's transaction and, with `lock`, with the mission row locked (`SELECT … FOR UPDATE`, A-18). Server side only: never send it to a client. 404 `NotFoundError` if the mission does not exist.
- `canView(viewer, missionId): Promise<boolean>`: the same rule as `GET /missions/{id}` (A-16).
- `listByAuthor(userId): Promise<MissionSummary[]>`: decision 4, read only; every state.
- `normalizeAnswer(text)`: A-10. `participations` must normalize each attempt with it before `bcrypt.compare(…, answerHash)`.

## REST API (`missions.openapi.yaml`)
| Endpoint | Who | Notes |
|---|---|---|
| `GET /categories` | everybody | the six of A-23 |
| `POST /missions` | logged in | a DRAFT; the author is always the caller |
| `GET /missions/{id}` | everybody (optional token) | detail, or the SECRET_TIMED preview (A-07) |
| `PATCH /missions/{id}` | author | needs `version` (A-06); `null` clears a field |
| `DELETE /missions/{id}` | author | DRAFT only |
| `POST /missions/{id}/publish` | author | DRAFT with at least one objective |
| `POST /missions/{id}/close` | author or admin | PUBLISHED only |
| `POST /missions/{id}/archive` | author or admin | CLOSED only, nobody still playing |
| `POST /missions/{id}/duplicate` | author | a new DRAFT, answers included (A-13) |
| `GET /missions/{id}/access` | author | the allow-list `[{ user, source, grantedAt }]` (R07) |
| `POST /missions/{id}/access` | author | MANUAL grant by `{ nickname }`, RESTRICTED missions only |
| `DELETE /missions/{id}/access/{userId}` | author | removes the MANUAL grant only; an INVITE grant stays (MA1) |

**Authorization, in the service, always in this order:** can the viewer see the mission? If not, **404** (A-16: a hidden mission does not leak). Then: may the viewer do this? If not, **403**.

**Error codes:**
- `INVALID_STATE` (409): the transition is not allowed (A-05).
- `VERSION_CONFLICT` (409): stale `version`, with `details.currentVersion`.
- `MISSION_LOCKED` (409): a locked field after the first acceptance, with `details.fields` (A-06).
- `NO_OBJECTIVES` (400): publish without objectives.
- `HAS_ACTIVE_PARTICIPATIONS` (409): archive while somebody plays.
- `MISSION_NOT_RESTRICTED` (409): a MANUAL grant on a PUBLIC mission (R07).
- `ALREADY_GRANTED` (409): the user already has a MANUAL grant (R07).

## Domain classes (`domain/`, pure, unit-tested in `tests/unit/missions-domain.test.ts`)
- `MissionLifecycle`, the state machine of A-05: `DRAFT → PUBLISHED → CLOSED → ARCHIVED`. Delete only a DRAFT; edit only DRAFT and PUBLISHED.
- `MissionRules`, the fields that must agree with each other (data model M1–M3, O2), and `normalizeAnswer`.
- `EditPolicy`, the editing rules of A-06 after the first acceptance.
- `VisibilityPolicy`, who sees a mission and who sees its objectives (A-05, A-07, A-16).

## Restricted visibility (R07, A-16, MA1)
- **Who sees a RESTRICTED mission:** the author, admins, users with a row in `MissionAccesses` and users already engaged. Anyone else gets **404**, with the same body as a mission that does not exist, from the detail and from every access endpoint.
- **One row per source (MA1):** `MANUAL` (the author, by nickname) or `INVITE` (an accepted invitation, R08). Removing the MANUAL grant keeps the access of an INVITE grant.
- **One way to write the list:** `MissionAccessService` is also `MissionAccessPort` (Strategy + Dependency Injection, bound in `register()`). The REST endpoints check the author, then call the same `grant` and `revoke` that `invitations` uses through `getPort('missionAccess')`. So the events are published in one place, only when a row really changes.
- **Visibility only widens after the first acceptance** (A-06, `EditPolicy`): RESTRICTED → PUBLIC, never back.
- **Search and map (R03)** will apply the same rule, so a RESTRICTED mission never shows up for users outside the list.

## Secret objectives (A-07, O2)
- `answerHash` is copied by **no** DTO mapper.
- A SECRET_TIMED mission seen before acceptance is a **preview**: no description, no objectives, location rounded to 2 decimals (about 1 km).
- The author, admins and engaged users (`ParticipationQueryPort.isUserEngaged`) get the full detail.
- Answers are stored only as bcrypt of the normalized text.

## Events
- **Emitted, after the commit:**
  - `mission.published { missionId, authorId }`;
  - `mission.updated { missionId, authorId }`, only for PUBLISHED missions;
  - `mission.closed { missionId, authorId, by: AUTHOR | ADMIN | SUSPENSION }`;
  - `mission.access.granted` and `mission.access.revoked { missionId, userId, source }` (R07), only when a row is added or removed.
- **Consumed:** `user.sessions.revoked` (contract-change #98). On `reason: SUSPENDED` the author's PUBLISHED missions are closed with `by: SUSPENSION` (A-04). It is idempotent: only missions still PUBLISHED change.

## Ports bound
- `missionAccess` (R07): `canView`, `grant` and `revoke`, idempotent.

## Ports used
- `participationQuery.hasStarted(missionId)`: the A-06 lock. The default (`false`) lasts until R04.
- `participationQuery.isUserEngaged(missionId, userId)`: the full secret detail, and ARCHIVED or RESTRICTED missions for past participants.
- The A-05 check "nobody still playing" before archiving has no port method yet. `MissionService` takes a `RunningParticipationsCheck` strategy whose default answers "nobody". It needs a contract-change on `ParticipationQueryPort` with P2 (R04).

## Data
- Migration `202612301230-missions-create-missions`: `Categories`, `Missions`, `Objectives` and `MissionAccesses`. Every rule of the data model is also a `CHECK`.
- `Mission` uses `version: true`, the optimistic lock (A-06).
- Seeds: `02-categories` (A-23, fixed IDs `CATEGORY_IDS`) and `03-missions`, six demo missions (fixed IDs `DEMO_MISSION_IDS`):

| Mission | Author | Kind |
|---|---|---|
| `fountain` | alice | ORDINARY; the mission of `07-notifications` |
| `secretCastle` | alice | SECRET_TIMED, 30 min |
| `teamHike` | bob | TEAM, 2–4 |
| `privateMuseum` | carol | RESTRICTED; dave in the allow-list |
| `draftMural` | alice | DRAFT |
| `closedPhotoWalk` | bob | CLOSED |

## Layout
`index.ts` (register + public API) · `missions.routes.ts` · `missions.controller.ts` · `services/` (`MissionService`, `MissionAccessService`, `MissionRepository`) · `domain/` (pure OOP classes) · `models/` · `dto/` · `missions.openapi.yaml`.
