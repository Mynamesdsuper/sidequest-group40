# Architecture: components and responsibilities

> **Owner:** P3 – Domenico Panaro · **Tasks:** DOC-ARCH-DRAFT (draft, due 2026-12-06), DOC-ARCH (final, due 2027-02-21)
> **Appendix C items covered:** architecture of the system; components and their responsibilities, with the rationale of the choices.
> **Status:** DRAFT. It describes the architecture frozen in Sprint 0 and the scaffold on `develop`. DOC-ARCH updates it to the delivered code and replaces the text diagrams with the Visual Paradigm exports in `docs/ingsw/img/`.
> **Sources:** ADR 0001–0006 (`docs/decisions/adr/`), `docs/design/data-model.md`, `docs/design/module-contracts.md`, `docs/api/realtime-events.md`, `docs/design/scaffold-spec.md`.

## 1. Architectural style

SideQuest is a **client–server web application**:

- a **single-page application** (Angular) running in the browser;
- a **backend** that is one deployable unit: a **layered, modular monolith** (Node.js, Express, Sequelize);
- a **relational database** (PostgreSQL).

The backend is **one process** but is split into **eight modules**. Each module has one owner and is a vertical slice: its own routes, services, domain classes, tables and OpenAPI fragment. Inside each module the code follows the **layered** style taught in the course (routes → controller → service → domain → data access).

**Why a modular monolith** (ADR 0002):

| Option | Verdict |
|---|---|
| Microservices | Rejected: deployment, networking and distributed transactions are unjustified for three developers and one database. The concurrency rules of R09 and R11 need **one** transaction across tables. |
| Unstructured monolith | Rejected: three people working in parallel would constantly change the same files. |
| **Modular monolith with owners** | Chosen: one process and one transaction scope, but clear boundaries. Each module is owned by one member (`.github/CODEOWNERS`), and the boundaries are checked by a lint rule. |

## 2. Overview

```mermaid
flowchart LR
  subgraph Browser
    SPA["Angular SPA<br/>core · features · shared/ui"]
  end
  subgraph Backend["Backend (Node.js, one process)"]
    HTTP["Express app<br/>/api/v1 · /health · /api/docs"]
    WS["Socket.IO server<br/>(same HTTP server)"]
    MODS["8 modules<br/>auth · users · missions · participations<br/>notifications · dashboard · invitations · teams"]
    CORE["shared core<br/>config · validation · errors · clock<br/>events · ports · db · realtime · openapi"]
    HTTP --> MODS
    WS --> MODS
    MODS --> CORE
  end
  DB[("PostgreSQL 17")]
  OSM["OpenStreetMap tiles"]
  SPA -- "REST + JSON (JWT)" --> HTTP
  SPA <-- "Socket.IO (JWT in handshake)" --> WS
  CORE -- "Sequelize" --> DB
  SPA -- "Leaflet map tiles" --> OSM
```

The only external service is the OpenStreetMap tile server, used by the map. There is no geocoding and no GPS (A-22), so the demo works without travelling and without paid services.

The UML component diagram (`docs/uml/components.puml`). Draft exported from PlantUML; DOC-ARCH replaces it with the Visual Paradigm drawing.

![Component diagram](../img/components.png)

## 3. Backend components

### 3.1 The modules

| Module | Owner | Requirements | Responsibility | Tables |
|---|---|---|---|---|
| `auth` | P1 | R01 | Register, login, logout; JWT issue and check; the `requireAuth`, `optionalAuth` and `requireRole` middleware that put the `Viewer` in `res.locals.viewer`. | – (never touches `Users`: it goes through the account functions of the `users` public API, contract-change #83) |
| `users` | P1 | R01 | Private and public profile, admin functions (search, suspend, promote). | `Users` |
| `missions` | P1 | R02, R03, R07 | Mission lifecycle (DRAFT → PUBLISHED → CLOSED → ARCHIVED), editing rules, explore and search, the secret-timed preview, restricted visibility (allow-list). Binds `MissionAccessPort`. | `Categories`, `Missions`, `Objectives`, `MissionAccesses` |
| `participations` | P2 | R04, R05, R09 | Accept, server-side timer, progress and proofs, review, outcomes, points, capacity and waitlist. Binds `ParticipationQueryPort`. | `Participations`, `ObjectiveProgresses`, `Proofs`, `PointsLedgers`, `WaitlistEntries` |
| `notifications` | P2 | R06 | Stores notifications and pushes them live. Binds `NotifierPort` and `RealtimePort`; subscribes to the domain events. | `Notifications` |
| `dashboard` | P2 | R06 | The personal area: read-only aggregation of the public APIs of `missions` and `participations`. | – |
| `invitations` | P3 | R08 | Invitations to restricted missions; grants and revokes access through `MissionAccessPort`. | `MissionInvitations` |
| `teams` | P3 | R10, R11, R12 | Teams, members and roles; team participation (wraps `participations`); ordered live team updates. Binds `TeamMembershipPort`. | `Teams`, `TeamMemberships`, `TeamInvitations`, `TeamProgressEvents` |

Modules are registered in a fixed order in `backend/src/modules/registry.ts`. Each module exports `register(ctx)` from its `index.ts`: it mounts its router, initialises its models and subscribes to events.

### 3.2 Layers inside a module

| Layer | File / folder | Responsibility |
|---|---|---|
| Routes | `<module>.routes.ts` | URL + HTTP method → controller; authentication middleware; input validation with `validate()`. |
| Controller | `<module>.controller.ts` | Reads the validated input and the `Viewer`, calls the service, chooses the status code. No business rules. |
| Service | `services/` | Use cases: **authorization** (author, participant, team admin…), transactions, locks, publishing events after the commit. |
| Domain | `domain/` | Pure classes with the non-trivial rules: policies and state machines (for example `TimerPolicy`, `TeamProgressReducer`). No database, no HTTP: they are unit-tested directly. |
| Data access | `models/`, `services/<module>.repository.ts` | Sequelize models of the module's own tables, used only by **Repository classes over the models** (for example `UserRepository`, `TeamRepository`). A Repository returns plain objects, so private columns such as the password hash cannot reach a response. Another module's tables are never queried directly. |
| DTO | `dto/` | Mappers from models to JSON. This is where the secret objectives are kept out of every response before acceptance (A-07). |

Authorization lives **in the services**, not only in the routes (CLAUDE.md §4), so every path to a use case (REST, Socket.IO, another module) is checked.

### 3.3 The shared core (`backend/src/shared/`)

| Component | Responsibility |
|---|---|
| `config` | Reads and validates `.env` at boot; the server refuses to start with a wrong configuration. |
| `validation` | The hand-written `Validator` and the `validate()` middleware → `400 VALIDATION_ERROR` with per-field details. |
| `errors` | The `AppError` hierarchy and the error handler with the uniform body `{ "error": { "code", "message", "details" } }`. |
| `clock` | `Clock` interface; `SystemClock` in production, `OffsetClock` in tests. Domain code never calls `Date.now()` (ADR 0003). |
| `events` | The typed in-process event bus (**Observer**) and the catalogue of domain events. |
| `ports` | The port interfaces (**Strategy**), the registry `bindPort` / `getPort` (**Dependency Injection**) and safe default implementations. |
| `db` | Sequelize connection, Umzug migrator and seeder, model registration. |
| `realtime` | Creation of the Socket.IO server on the HTTP server. |
| `openapi` | Merges the per-module OpenAPI fragments into one document, served by Swagger UI at `/api/docs`. |
| `testing` | Test-only router (`/__test__/reset`, `/__test__/clock`), mounted only when `NODE_ENV=test`. |

## 4. How the modules talk to each other

A module never imports another module's internal files: an ESLint rule (`backend/eslint-rules/`) fails the build on such an import. Three mechanisms are allowed:

| Mechanism | Pattern | When | Example |
|---|---|---|---|
| Public API (`index.ts`) | – | A synchronous call to a module that is always present. | `teams` calls `participations.accept(...)` for a team participation. |
| Port | **Strategy** + **Dependency Injection** | The provider is built later, or the caller must not depend on it. The default implementation lets the caller work before the provider exists. | `invitations` grants access with `getPort('missionAccess').grant(...)`; until R07 binds the real port, the default is used. |
| Domain event | **Observer** | Side effects in other modules, after the commit. | `participations` publishes `participation.status.changed`; `notifications` stores and pushes the notification. |

Events are published **only after the database commit**, so a subscriber never reacts to a change that was rolled back. Their payloads carry IDs and small facts, never secret data (A-07).

The ports and their providers (the "used by" column is the planned use; DOC-ARCH checks it against the code):

| Port | Provided by | Used by |
|---|---|---|
| `MissionAccessPort` | `missions` (R07) | `missions`, `invitations`, `participations` |
| `ParticipationQueryPort` | `participations` (R04, R09) | `missions` (editing lock, availability filter) |
| `TeamMembershipPort` | `teams` (R10) | `participations`, `notifications` |
| `NotifierPort`, `RealtimePort` | `notifications` (R06A) | every module that notifies or pushes live updates |

## 5. Frontend components

The SPA mirrors the backend ownership (`frontend/src/app/`):

| Folder | Responsibility | Owner |
|---|---|---|
| `core/api` | Base URL, HTTP error interceptor (toast with the server message). | shared |
| `core/auth` | `AuthService` (token in `localStorage`, current user), `authInterceptor` (adds the `Authorization` header), `authGuard`, `adminGuard`. | P1 |
| `core/realtime` | `RealtimeService`: one Socket.IO connection, JWT in the handshake, reconnection. | P2 |
| `core/layout` | `Shell` (header, navigation, toasts), home page, 404 page. | shared |
| `shared/ui` | Own components, no UI library: `ConfirmDialog`, `EmptyState`, `ErrorBanner`, `FormField`, `LoadingSpinner`, `PageHeader`, `ToastContainer`. | shared |
| `features/*` | One lazily-loaded feature per area: `auth`, `profile`, `admin`, `missions`, `explore` (P1); `participation`, `waitlist`, `notifications`, `dashboard` (P2); `invitations`, `teams`, `team-play` (P3). | as listed |

A feature imports another feature only through its `public-api.ts`. All routes are declared in `app.routes.ts` and loaded on demand.

## 6. Cross-cutting concerns

| Concern | Where it is handled |
|---|---|
| Authentication | `auth` middleware (JWT with `tokenVersion`, A-02); the Socket.IO handshake uses the same token. |
| Authorization | Services. Restricted resources answer **404**, never 403 (A-16). User IDs and roles never come from the request body. |
| Input validation | `validate()` on body, params and query of every endpoint (A-26). |
| Errors | `AppError` hierarchy, one JSON format; a `409` always carries a code the client can act on. |
| Time | Server `Clock` only; the client gets `deadlineAt` and `serverNow` and just displays the countdown (ADR 0003). |
| Concurrency | PostgreSQL transactions: `SELECT … FOR UPDATE` for capacity and team caps, `version` columns for optimistic locking, partial unique indexes (ADR 0005). |
| Secret objectives | DTO mappers with tests: no objective title, description or answer before acceptance (A-07). |
| Uploads | Type and size checked, random file names, served only through an authenticated endpoint (A-25). |

## 7. Deployment view

| Environment | Components |
|---|---|
| Development | PostgreSQL in Docker (`docker compose up -d db`); backend with `npm run dev`; frontend with `npm start`. `npm run setup:dev` prepares everything. |
| Demo | `docker-compose.demo.yml`: `db`, `backend` (migrates, seeds the demo accounts, starts) and `frontend` (static build served by nginx). Ports are bound to `127.0.0.1` only. |
| Continuous integration | GitHub Actions `ci.yml`: jobs `backend` (lint, typecheck, migrations, unit and integration tests with coverage on a PostgreSQL service, build), `frontend` (lint, typecheck, tests, production build), `e2e` (Playwright on the full stack), `plan` (validation of the task plan). `sonar.yml`: SonarCloud analysis of the backend with test coverage. The four CI jobs are required by the branch protection of `develop` and `main`. |

## 8. To complete in DOC-ARCH (final)

- Redraw the UML component diagram drafted in DOC-DESIGN-DRAFT (`docs/uml/components.puml`) in Visual Paradigm, export it to `docs/ingsw/img/` and use it in place of the overview of §2.
- Check §3 and §5 against the delivered code: names of the domain classes, ports actually bound, events actually subscribed. The design classes are in `class-diagram.md`, the persistence model in `persistence.md`.
- Socket.IO authentication (review note 1 on #77): the handshake must make the same checks as `requireAuth` (`tokenVersion`, user status). This needs a function `authenticate(token)` in the `auth` public API, proposed in contract-change #83; describe it here once it is agreed.
- Socket error codes (review note 2 on #77): REST answers `UNAUTHORIZED` for a missing token and `INVALID_TOKEN` for a forged, expired or revoked one, while `docs/api/realtime-events.md` uses only `UNAUTHORIZED` on the socket. Aligning them is a change to the frozen events contract (owner P2), so it needs a contract-change first.
