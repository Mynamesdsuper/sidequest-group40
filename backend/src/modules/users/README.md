# Module `users`

| | |
|---|---|
| Owner | P1 – Vincenzo Pio Lubrano |
| Requirements | R01 |
| Status | backend done (R01): profile, public profile, admin functions, public API. Frontend: R01 part 3 |

## Responsibility
Own profile, public profile (A-03) and admin user management (A-04).

## REST (`users.openapi.yaml`)
| Method | Path | Who | Notes |
|---|---|---|---|
| GET / PATCH | `/me` | user | private profile; `""` clears a field; role, status, email, id in the body are ignored |
| PUT | `/me/password` | user | served by `auth`; logs out every session (A-02) |
| GET | `/users/{id}` | guest | public profile (A-03); email and full name only for the user and admins |
| GET | `/users?q=&status=&page=&pageSize=` | admin | search by part of nickname or email |
| PATCH | `/users/{id}/status`, `/users/{id}/role` | admin | never on yourself (409 `CANNOT_CHANGE_SELF`); suspension logs the user out |

## Public API (`index.ts`)
`getPublicProfile(id)` (404 if unknown, never email or full name), `findByNickname(nickname)` (case-insensitive, `UserSummary | null`), `getSummaries(ids)` (`Map<id, UserSummary>`, unknown ids left out). `UserSummary = { id, nickname, avatarUrl }`. Contract: `docs/design/module-contracts.md`.

Used only by `auth` (contract-change #83): `createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion`, `getPasswordHash`, `updatePasswordHash`. They return plain objects, never the Sequelize model, so the password hash cannot leak into a response. **Warning:** `findAuthByEmail` and `getPasswordHash` return password hashes, so only `auth` may import them (module-contracts.md, `users`).

## Design
- `domain/ProfilePolicy`: the profile editing rules (nickname format, http(s) avatar, `""` → null). Pure, unit-tested.
- `services/UserService`: use cases; checks the ADMIN role again (authorization in the service, not only in the route).
- `services/UserRepository` (**Repository**): the only class that queries `Users`.
- `PointsReader` (**Strategy**): the source of the total points (A-03, A-12). Default: 0 for everybody, until R05 (P2) provides the `PointsLedger` sum.
- The router is built in `register()`: `auth` imports `users` and `users` needs the auth middleware, so they are read only when both files are loaded.

## Data
- Table `Users` (migration `202612181402-users-create-users`): `CHECK` on role, status and nickname format; unique indexes on `lower(email)` and `lower(nickname)` (G4).
- Seed `01-users`: the demo accounts of `docs/design/scaffold-spec.md` §7.6, with fixed IDs exported as `DEMO_USER_IDS` for the other seeds.

## Events
- Emitted: `user.sessions.revoked` `{ userId, reason: LOGOUT | PASSWORD_CHANGED | SUSPENDED }` (contract-change #98), after each successful `tokenVersion` increment: logout (`incrementTokenVersion`), password change (`updatePasswordHash`), suspension (`PATCH /users/{id}/status`, only on a real ACTIVE → SUSPENDED change). `notifications` disconnects the user's sockets; `missions` closes the PUBLISHED missions of a SUSPENDED user (A-04, R02). It replaces the `user.suspended` event discussed in #61.
- Consumed: none.

## Layout
`index.ts` (register + public API) · `users.routes.ts` · `users.controller.ts` · `services/` · `domain/` (pure OOP classes) · `models/` · `dto/` · `users.openapi.yaml`.
