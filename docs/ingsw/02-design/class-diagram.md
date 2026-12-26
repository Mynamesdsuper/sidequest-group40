# Class diagrams: domain model and design classes

> **Owner:** P3 – Domenico Panaro · **Tasks:** DOC-DESIGN-DRAFT (draft, due 2027-01-03), DOC-ARCH (final, due 2027-02-21)
> **Appendix C items covered:** design class diagram.
> **Status:** DRAFT. The domain model follows the frozen data model. The design classes are those built so far: `auth` and `users` (R01) on `develop`, and `teams` (R10) in PR #88. DOC-ARCH adds the classes of the modules built later and replaces the PlantUML drafts with the Visual Paradigm exports in `docs/ingsw/img/`.
> **Sources:** `docs/uml/domain-class.puml` (diagrams `domain-model` and `design-classes`), `docs/design/data-model.md`, `docs/design/module-contracts.md`, the code in `backend/src/`.

## 1. Two diagrams, two questions

| Diagram | Question it answers | Source of truth |
|---|---|---|
| **Domain model** (`domain-model`) | Which concepts exist, what they know, how they are related, with which multiplicities. | `docs/design/data-model.md`. The tables are the persistence view of the same model (`persistence.md`). |
| **Design classes** (`design-classes`) | Which classes implement a use case, how the responsibilities are split across the layers, which patterns connect them. | The code: one package per module, plus `shared`. |

Both are drawn in UML class notation. In the domain model, identifiers, `createdAt` / `updatedAt` and `version` are left out, and every foreign key is drawn as an association, not as an attribute.

## 2. Domain model

![Domain model](../img/domain-model.png)

*Draft exported from PlantUML; DOC-ARCH replaces it with the Visual Paradigm drawing.*

The 16 entities are grouped by the module that owns them (one owner per table, ADR 0002):

| Package | Entities | Central idea |
|---|---|---|
| `users`, `missions` (P1) | `User`, `Category`, `Mission`, `Objective`, `MissionAccess` | A mission is a composition of ordered objectives (`Mission *-- Objective`). Its life cycle is `MissionStatus`; the state diagrams of Mission and Participation are in `docs/uml/participation-state.puml` (DOC-STATE). `MissionAccess` is the allow-list of a RESTRICTED mission. |
| `participations`, `notifications` (P2) | `Participation`, `ObjectiveProgress`, `Proof`, `PointsLedger`, `WaitlistEntry`, `Notification` | A participation is one attempt at a mission, by a user or a team. It has one `ObjectiveProgress` per objective, which collects proofs and reviews. |
| `invitations`, `teams` (P3) | `MissionInvitation`, `Team`, `TeamMembership`, `TeamInvitation`, `TeamProgressEvent` | A team is a set of memberships with a role. Its live progress is an ordered log of `TeamProgressEvent` per participation. |

Design decisions visible in the diagram:

- **Who takes part (USER or TEAM).** `Participation` and `WaitlistEntry` have two optional associations, `0..1` to `User` and `0..1` to `Team`, and a discriminator `participantType`. Exactly one of them is set (a `CHECK` in the database). One class serves both individual and team missions, so R11 adds no second state machine. Inheritance was rejected: Sequelize has no table inheritance, and two tables would duplicate the timer and the capacity rules.
- **Membership is a class, not a plain many-to-many.** `TeamMembership` has its own attributes (`role`, `joinedAt`, `leftAt`) and keeps history. Leaving sets `leftAt`; rejoining adds a new object (TM1). The current members are those with `leftAt` empty.
- **Nothing that counts is deleted.** `PointsLedger`, `Proof` and `TeamProgressEvent` are append-only (`<<append-only>>`). Users are suspended and teams disbanded, never deleted (A-04, A-19). The total points of a user are derived (`SUM` of the ledger), not stored (U1).
- **Invitations are one object per pair.** One `MissionInvitation` per (mission, invitee) and one `TeamInvitation` per (team, invitee). A new invitation reopens the object as `PENDING` (A-17, TI1). The transitions are in `docs/design/data-model.md` and in contract-change #89 for team invitations.
- **Enumerations instead of booleans.** Every life cycle is an enumeration (`MissionStatus`, `ParticipationStatus`, `InvitationStatus`, …). Each has its transition table, so a state machine can refuse any transition that is not listed.

## 3. Design classes

![Design classes](../img/design-classes.png)

*Draft exported from PlantUML; DOC-ARCH replaces it with the Visual Paradigm drawing.*

### 3.1 Layers of a module

Every module splits a use case across the same layers (`architecture.md` §3.2). The diagram shows them for `teams`:

| Layer | Class (teams) | Responsibility |
|---|---|---|
| Controller | `TeamsController` (not in the diagram) | Reads the validated input and the `Viewer`, calls the service, chooses the status code. |
| Service | `TeamService`, `TeamInvitationService` | Use cases. They check **authorization** (non-member → 404, member who is not the team admin → 403), open the transaction, lock the `Team` row, call the domain classes and publish events after the commit. |
| Domain | `TeamRoster`, `TeamName`, `TeamInvitationState` | Pure rules, with no database and no HTTP, unit-tested directly. `TeamRoster` holds the A-19 rules (6 members, the admin must transfer the role before leaving, the last member disbands the team). `TeamName` normalizes and checks the name. `TeamInvitationState` is the state machine of an invitation. |
| Data access | `TeamRepository` | The only class that uses the Sequelize models of the module: queries, row locks (`SELECT … FOR UPDATE`) and the conditional `UPDATE` of invitations. |

`auth` and `users` follow the same split: `AuthService` and `UserService` are services; `TokenService`, `PasswordPolicy`, `ProfilePolicy` and `BcryptPasswordHasher` are domain classes; `UserRepository` is the data access. `UserRepository` returns plain objects, so the password hash can never reach a response (review note on #77).

### 3.2 Patterns (named as in the course)

| Pattern | Where | Why |
|---|---|---|
| **Strategy** | The ports (`TeamMembershipPort`, `MissionAccessPort`, …), `PasswordHasher` (`BcryptPasswordHasher`), `Clock` (`SystemClock`, `OffsetClock`) | The caller depends on an interface; the implementation can change. With `OffsetClock` the tests move time forward without waiting. |
| **Dependency Injection** | Constructors of the services (`new TeamService(repository, users, clock, bus)` in `teams/index.ts`); `bindPort` / `getPort` for the ports | Dependencies are passed in, not created inside, so a test can pass stubs. The owner of a port binds the real implementation; until then a safe default answers. |
| **Adapter** | `membership` in `teams/index.ts`: it implements `TeamMembershipPort` on top of `TeamRepository`. The public API of `users` (`users/index.ts`) implements the `AccountStore` and `AuthStateReader` interfaces of `auth` and the `UserDirectory` interface of `teams`. | The port interface is fixed by the contract; the adapter maps it to what the module already has. |
| **Observer** | `EventBus`: `publish` after the commit, `subscribe` in `register(ctx)` | A module announces a fact (`team.member.joined`) without knowing who reacts (`notifications`). |
| **Repository** | `TeamRepository`, `UserRepository` | The services never build queries; the data access is in one class per module, easy to replace in a test. |
| **Singleton** | `eventBus` (one instance per process, `shared/events`) and the port registry | One bus and one registry for the whole application. |

### 3.3 Planned domain classes

Two classes are specified now, because the INGSW document tests them with documented unit tests (`docs/tecweb/e2e-catalogue.md`, UT-1 and UT-2). Both have at least two parameters and receive their dependencies, so tests use stubs:

| Class | Method | Owner, task |
|---|---|---|
| `TimerPolicy` | `evaluate(participation, now: Date): { state: NOT_TIMED \| RUNNING \| EXPIRED \| ENDED, remainingSeconds }` | P2, R04 (DOC-UNIT-TIMER) |
| `TeamProgressReducer` | `apply(state: TeamProgressState, update: ProgressUpdate): ApplyResult` | P3, R11 (DOC-UNIT-TEAM) |

## 4. To complete in DOC-ARCH (final)

- Add the design classes of `missions`, `participations`, `notifications`, `dashboard` and `invitations` when they are merged, and check the planned classes against the code.
- Redraw both diagrams in Visual Paradigm and export them to `docs/ingsw/img/`. Split the design-class diagram per module if it becomes too large for one page.
