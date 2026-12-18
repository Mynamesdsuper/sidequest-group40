# Module `users`

| | |
|---|---|
| Owner | P1 – Vincenzo Pio Lubrano |
| Requirements | R01 |
| Status | in progress (R01): `Users` table, demo seed and the account functions for `auth` are done |

## Responsibility
Own profile, public profile (A-03) and admin user management (A-04).

## Public API (`index.ts`)
`getPublicProfile(id)`, `findByNickname(nickname)`, `getSummaries(ids)` (to do). Contract: `docs/design/module-contracts.md`.

Used only by `auth` (contract-change pending): `createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion`. They return plain objects, never the Sequelize model, so the password hash cannot leak into a response.

## Data
- Table `Users` (migration `202612181402-users-create-users`): `CHECK` on role, status and nickname format; unique indexes on `lower(email)` and `lower(nickname)` (G4).
- Seed `01-users`: the demo accounts of `docs/design/scaffold-spec.md` §7.6, with fixed IDs exported as `DEMO_USER_IDS` for the other seeds.

## Events
- Emitted: to be listed when implemented (catalogue: `backend/src/shared/events/domain-events.ts`).
- Consumed: to be listed when implemented.

## Layout
`index.ts` (register + public API) · `users.routes.ts` · `users.controller.ts` · `services/` · `domain/` (pure OOP classes) · `models/` · `dto/` · `users.openapi.yaml`.
