# Module `auth`

| | |
|---|---|
| Owner | P1 – Vincenzo Pio Lubrano |
| Requirements | R01 |
| Status | backend done (R01): register, login, logout, password change and the middleware |

## Responsibility
Register, login, logout and password change with JWT (`tokenVersion`, A-02) and the authentication middleware exported to every module: `requireAuth`, `optionalAuth`, `requireRole(role)`.

## Public API (`index.ts`)
Middleware `requireAuth`, `optionalAuth`, `requireRole(role)`, and `authenticateToken(token): Promise<Viewer>`: the same check for a token that does not come from an HTTP header (the Socket.IO handshake of `notifications`, R06A; contract-change #98). Contract: `docs/design/module-contracts.md`.

```ts
router.get('/me/teams', requireAuth, controller.list);                 // logged-in users only (401)
router.get('/missions', optionalAuth, controller.search);              // guests allowed (viewer = null)
router.get('/users', requireAuth, requireRole('ADMIN'), controller.list); // admins only (403)
// in the service: const viewer = res.locals.viewer as Viewer  -> { id, role }
```

A token is accepted only if its signature and expiry are valid, the user is ACTIVE, and its `tv` equals the user's current `tokenVersion`. The role in the `Viewer` comes from the database, so a demoted admin loses access at the next request.

## Design
- `domain/`: `PasswordHasher` (Strategy, bcrypt implementation), `PasswordPolicy` (8 characters to 72 bytes), `TokenService` (JWT HS256, time from the server `Clock`).
- `services/`: `AuthService` (register, login, logout, password change), `Authenticator` (the middleware).
- Serves `PUT /me/password` (listed under `users` in the contract): the old password is checked again, and the new hash and `tokenVersion + 1` are written in one UPDATE, so every session is logged out.
- Uses the account functions of `users` (`createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion`, `getPasswordHash`, `updatePasswordHash`), received by Dependency Injection in `index.ts` (contract-change #83).
- Rate limits (`auth.rate-limits.ts`): 10 failed logins per 15 minutes, 20 registrations per hour, per IP.

## Events
- Emitted: `user.registered` `{ userId }` after a successful registration (Observer; no subscriber yet).
- Logout and password change go through `users`, which publishes `user.sessions.revoked` (see the `users` README).
- Consumed: none.

## Layout
`index.ts` (register + public API) · `auth.routes.ts` · `auth.controller.ts` · `services/` · `domain/` (pure OOP classes) · `models/` · `dto/` · `auth.openapi.yaml`.
