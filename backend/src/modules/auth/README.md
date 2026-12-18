# Module `auth`

| | |
|---|---|
| Owner | P1 – Vincenzo Pio Lubrano |
| Requirements | R01 |
| Status | in progress (R01): register, login, logout and the middleware are done |

## Responsibility
Register, login, logout with JWT (`tokenVersion`, A-02) and the authentication middleware exported to every module: `requireAuth`, `optionalAuth`, `requireRole(role)`.

## Public API (`index.ts`)
Middleware `requireAuth`, `optionalAuth`, `requireRole(role)`. Contract: `docs/design/module-contracts.md`.

```ts
router.get('/me/teams', requireAuth, controller.list);                 // logged-in users only (401)
router.get('/missions', optionalAuth, controller.search);              // guests allowed (viewer = null)
router.get('/users', requireAuth, requireRole('ADMIN'), controller.list); // admins only (403)
// in the service: const viewer = res.locals.viewer as Viewer  -> { id, role }
```

A token is accepted only if its signature and expiry are valid, the user is ACTIVE, and its `tv` equals the user's current `tokenVersion`. The role in the `Viewer` comes from the database, so a demoted admin loses access at the next request.

## Design
- `domain/`: `PasswordHasher` (Strategy, bcrypt implementation), `PasswordPolicy` (8 characters to 72 bytes), `TokenService` (JWT HS256, time from the server `Clock`).
- `services/`: `AuthService` (register, login, logout), `Authenticator` (the middleware).
- Uses the account functions of `users` (`createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion`), received by Dependency Injection in `index.ts` (contract-change pending).
- Rate limits (`auth.rate-limits.ts`): 10 failed logins per 15 minutes, 20 registrations per hour, per IP.

## Events
- Emitted: none.
- Consumed: none.

## Layout
`index.ts` (register + public API) · `auth.routes.ts` · `auth.controller.ts` · `services/` · `domain/` (pure OOP classes) · `models/` · `dto/` · `auth.openapi.yaml`.
