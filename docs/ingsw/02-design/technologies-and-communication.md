# Technologies and frontend–backend communication

> **Owner:** P3 – Domenico Panaro · **Tasks:** DOC-ARCH-DRAFT (draft, due 2026-12-06), DOC-ARCH (final, due 2027-02-21)
> **Appendix C items covered:** technologies adopted and their trade-offs; how the frontend and the backend communicate.
> **Status:** DRAFT. It describes the stack and the contracts frozen in Sprint 0. DOC-ARCH checks it against the delivered code (versions, libraries actually used).
> **Sources:** ADR 0001 (stack), 0003 (timer), 0004 (realtime), 0005 (PostgreSQL), 0006 (alignment with the course); `docs/design/module-contracts.md`; `docs/api/realtime-events.md`.

## 1. Technologies

Rule (ADR 0006): use what the course teaches; every choice that the course has not covered (yet) has a written reason.

| Layer | Technology | Why | In the course? | Main alternative rejected |
|---|---|---|---|---|
| Language | **TypeScript** (strict), backend and frontend | Typed contracts between modules written by three people, checked at compile time; classes map 1:1 to the UML class diagram; Angular requires it anyway. | JavaScript yes, TypeScript no | Plain JavaScript |
| Runtime | **Node.js 22** LTS + npm | Taught; one language on client and server. | yes | – |
| Web framework | **Express 5** | Taught: routers, middleware, async error handling. | yes | – |
| ORM and data access | **Sequelize 6** + `pg` | Taught: models, associations, transactions; row locks (`FOR UPDATE`) and optimistic locking (`version`) out of the box. | yes | Raw SQL |
| Schema changes | **Umzug** migrations | Three people change the schema: versioned migrations are ordered, reviewable and reproducible in CI. | no (`sync()` was shown) | `sequelize.sync()` |
| Database | **PostgreSQL 17** (Docker) | The domain is relational; R09 and R11 need real transactions, row locks and partial unique indexes (ADR 0005). | yes (relational DB) | SQLite, MongoDB |
| Authentication | **JWT** (`jsonwebtoken`, secret `TOKEN_SECRET`) + **bcryptjs** | JWT in the `Authorization` header is the taught approach; bcrypt keeps passwords out of clear text. `tokenVersion` gives a real logout (A-02). | JWT yes, bcrypt no | Server sessions |
| Hardening | `helmet`, `cors`, `express-rate-limit` | Standard security headers, allowed origin, brute-force protection on login and register. | `cors` yes | – |
| Validation | Hand-written `Validator` + `validate()` | Only taught concepts (a class with rules and a middleware), no extra library. | concepts yes | Validation library |
| Realtime | **Socket.IO 4** | R06 and R12 need prompt updates; R12 needs ordering and reconnection. Rooms, automatic reconnection and acks come with the library (ADR 0004). | no | Polling, SSE, raw WebSocket |
| API documentation | **OpenAPI 3.1** fragments per module + Swagger UI | "Documented APIs" is required; each owner writes the fragment of their module. | OpenAPI yes | – |
| Frontend | **Angular** (standalone components, signals, SCSS), **no UI component library** | SPA framework announced for the course; own components keep the UI under our control. | announced | React, Vue |
| Map | **Leaflet** + **OpenStreetMap** | Taught; no API key, attribution shown. | yes | Google Maps |
| Tests | **Jest** + ts-jest + **supertest**; **Playwright** | xUnit-family unit tests and ≥ 10 automated E2E tests are required; Playwright drives several browser contexts (needed for live updates between users). | not yet | – |
| Quality and process | Git + GitHub, GitHub Actions, **SonarCloud**, ESLint, Prettier, Docker | Taught in INGSW; SonarCloud gives the backend report for the process chapter. | yes | – |

**Trade-offs we accept.** TypeScript, Socket.IO, Umzug and Playwright add tooling that the course has not covered, so each of them must be explained at the exam (ADR 0006). In return, the contracts between modules are checked by the compiler, R12 is realistic, the schema is reproducible and the E2E tests can simulate two users at once.

## 2. How the frontend and the backend communicate

There are two channels on the **same** HTTP server: **REST** for every request and command, **Socket.IO** for server-initiated updates. The browser reaches the backend at `http://localhost:3000` (the backend allows only the frontend origin, `FRONTEND_ORIGIN`, through CORS).

### 2.1 REST (`/api/v1`)

| Aspect | Rule |
|---|---|
| Format | JSON only; uploads (image proofs) are `multipart/form-data`. |
| URIs | Plural nouns for collections (`/missions`, `/waitlist-entries`), lowercase-hyphen, no trailing slash; verbs only for actions that are not CRUD (`/publish`, `/accept`, `/claim`, `/abandon`). `/me/...` are the caller's own items: no user ID ever comes from the client. |
| Authentication | `Authorization: Bearer <JWT>`, added by `authInterceptor`. Guest endpoints accept a missing token. |
| Errors | One body for every error: `{ "error": { "code", "message", "details" } }`. `400` validation, `401` not logged in, `403` not allowed on a visible resource, `404` missing **or not visible** (A-16), `409` state conflict with a code the client switches on, `413`/`415` upload, `429` rate limit. The frontend `errorInterceptor` shows the message. |
| Pagination | `?page=&pageSize=` → `{ items, page, pageSize, total }`. |
| Concurrency | The client sends the `version` it read; a stale one gets `409 VERSION_CONFLICT` with the current state in `details.current`. |
| Time | Responses about timed participations carry `deadlineAt` and `serverNow`. The client computes its offset from `serverNow` and only displays the countdown; every decision (expiry, late submission) is taken on the server with its `Clock` (ADR 0003). |
| Documentation | The merged OpenAPI document at `/api/docs` (Swagger UI) and `/api/docs.json`. |

The full list of endpoints is in `docs/design/module-contracts.md` (REST surface, FROZEN by S0-API).

### 2.2 Socket.IO

| Aspect | Rule |
|---|---|
| Connection | One connection per tab, opened by `RealtimeService` after login; the JWT is sent in the handshake (`auth.token`) and checked like a REST request. An invalid token → `connect_error` `UNAUTHORIZED`. |
| Rooms | `user:<userId>`: joined automatically on connection; receives `notification:new` and `participation:updated`. `team-participation:<id>`: joined with `team-progress:join` (authorized in the `teams` service, otherwise `NOT_FOUND`); receives `team-progress:update` and `team-progress:presence`. |
| Direction | Server → client for updates; client → server only for `team-progress:join` and `team-progress:leave` (with an ack). Commands always go through REST. |
| When the server emits | Only **after** the database commit, so the client never sees a change that was rolled back. |

### 2.3 Ordering and reconnection of team updates (R12, A-21)

```mermaid
sequenceDiagram
  participant A as Member A (browser)
  participant S as Backend
  participant DB as PostgreSQL
  participant B as Member B (browser)
  B->>S: team-progress:join {participationId}
  S-->>B: ack {ok, lastSeq: 7}
  B->>S: GET /team-participations/:id
  S-->>B: snapshot + lastSeq 7
  A->>S: POST /team-participations/:id/objectives/:oid/submissions
  S->>DB: BEGIN · update progress · INSERT TeamProgressEvent seq 8 · COMMIT
  S-->>A: 200 snapshot + seq 8
  S-->>B: team-progress:update {seq: 8, state}
  Note over B: applies it: 8 = 7 + 1
  Note over B: on a gap (seq > lastSeq + 1) or a reconnection:<br/>join again, then GET the snapshot
```

The `seq` is strictly increasing per participation and is written in the same transaction as the change, so the order seen by every member is the order of the commits. Individual participations do not need a sequence: `participation:updated` carries the `version`, and the client ignores a payload that is not newer than the state it has.

## 3. To complete in DOC-ARCH (final)

- Update the versions and the list of libraries from the `package.json` files of the delivered code.
- Replace the sequence above with the Visual Paradigm sequence diagram of `dynamic-diagrams.md`.
- Add the measured behaviour if useful (for example the reconnection test of the E2E catalogue).
- §2.2: "checked like a REST request" holds only when the handshake also checks `tokenVersion` and the user status (function `authenticate(token)` of `auth`, contract-change #83); the socket error codes may change to match REST (`UNAUTHORIZED` / `INVALID_TOKEN`). See `architecture.md` §8 (review notes 1 and 2 on #77).
