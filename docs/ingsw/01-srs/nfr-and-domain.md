# Non-functional and domain requirements

> **Owner:** P1 – Vincenzo Pio Lubrano · **Task:** DOC-SRS (due 2027-02-21)
> **Appendix C items covered:** SRS – non-functional requirements and domain requirements.
> **Status:** DRAFT (30 Dec 2026). The values are those of the code delivered so far (R01, R02, R07, R10, R06A) and of the frozen design for the rest. The **Verified by** column is completed after the FREEZE.
> **Sources:** `docs/reference/requirements.md` (cross-cutting requirements, Appendix B), `docs/decisions/assumptions.md`, `docs/decisions/adr/`, `docs/design/data-model.md`.

Each requirement has an ID, a **testable criterion** and the way it is checked. "Integration test" means a Jest + supertest test in `backend/tests/integration/`; "E2E" means a Playwright spec in `e2e/tests/`, run on a desktop and a mobile browser.

## 1. Non-functional requirements

### Security (S)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-S1 | Passwords are protected. | Stored only as bcrypt (cost 10); 8 characters at least and 72 bytes at most (bcrypt ignores the rest); never in a response. | Unit `auth-domain.test.ts`; integration `auth.test.ts` |
| NFR-S2 | Sessions end for real. | A token lasts at most 2 h. Logout, password change and suspension make **every** older token fail at the next request (token version, A-02). | Integration `session-revocation.test.ts`; E2E-01 (the old token gets 401 after logout) |
| NFR-S3 | Guessing passwords is slowed down. | At most 10 logins per 15 minutes and 20 sign-ups per hour from one address, then 429. | Integration `auth.test.ts` |
| NFR-S4 | Secret objectives do not leak. | Before acceptance no response contains objective titles, descriptions or answers of a secret mission; answers are stored only as bcrypt of the normalized text, and no response ever contains the hash (A-07, A-10). | Integration `missions.test.ts` (checks on the raw JSON); E2E-02 |
| NFR-S5 | Restricted content cannot be reached. | A user outside the allow-list gets **404**, with the same body as a mission that does not exist, from every endpoint about the mission; the mission is absent from lists, map and search (A-16). | Integration `mission-access.test.ts`; E2E-04 |
| NFR-S6 | Authorization is checked on the server. | Every rule is checked in the service layer; ids and roles sent by the client are never trusted (the author is always the caller, the role is read from the database). Each endpoint has at least one test where an unauthorized caller is refused. | Integration tests of every module (authorization-negative cases) |
| NFR-S7 | Every input is validated. | Body, path and query of every endpoint pass through the shared `Validator`; text fields have the same length limits as the database (A-26). An invalid request gets 400 with the wrong fields listed. | Integration tests; unit `core.test.ts` |
| NFR-S8 | Uploaded images are safe and private. | Only JPEG, PNG or WebP, at most 5 MB, stored under random names and served only to the participants, the author and the admins through an authenticated endpoint (A-25). | Integration tests of R05 |
| NFR-S9 | Personal data are minimized. | Email and full name are visible only to the user and to the admins (A-03). | Integration `users.test.ts` |

### Time (T)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-T1 | The remaining time cannot be extended by the client. | The deadline is fixed by the server clock at acceptance; responses carry `deadlineAt` and `serverNow`, and every decision is taken on the server. Reloading, changing device or moving the local clock does not change it (A-08). | Integration tests of R04 with the test clock; E2E of R04 |
| NFR-T2 | Late and expired work is handled the same way every time. | A submission counts up to 10 s after the deadline, then 409 `DEADLINE_PASSED` (A-09). Expired participations are recognized at every read and at least every 30 s by a background sweeper. | Unit `TimerPolicy` (DOC-UNIT-TIMER); integration tests of R04 |

### Concurrency (C)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-C1 | The last slot is given once. | With many users accepting the last slot together, exactly one succeeds; the others get 409 `MISSION_FULL` (row lock on the mission, A-18). | Integration tests of R04 and R09 |
| NFR-C2 | An edit and an acceptance cannot overlap. | An edit carries the version it read; a stale version gets 409 `VERSION_CONFLICT`. The mission row is locked while the edit checks whether the mission was accepted (A-06). | Integration `missions.test.ts` |
| NFR-C3 | Team progress stays consistent. | Two members sending the same objective together: one is saved, the other gets 409 with the latest state (A-20). | Integration tests of R11 |
| NFR-C4 | Admin actions are atomic. | Two admins suspending the same user together produce one suspension and one event (one conditional `UPDATE`). | Integration `session-revocation.test.ts` |

### Real time (R)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-R1 | Notifications arrive without reloading. | A new notification appears on the open page through Socket.IO and is also stored, so it can be read later (A-15). | E2E of R06 |
| NFR-R2 | Team updates keep their order. | Each change has a strictly increasing sequence number; the page applies only the next one and, after a gap or a reconnection, reloads the whole state (A-21). | Unit `TeamProgressReducer` (DOC-UNIT-TEAM); E2E of R12 |

### Usability and accessibility (U)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-U1 | Every flow works on desktop and mobile. | Every page is usable from 360 px wide to desktop size, without horizontal scrolling. | Every E2E runs on a desktop and a mobile browser; screenshots in the PRs (`docs/tecweb/img/`) |
| NFR-U2 | The interface is accessible. | Every field has a label; the map has a keyboard alternative (typed coordinates); text and background colours meet WCAG AA; the Angular template accessibility lint rules pass. | `npm run lint` in CI; contrast table in `docs/design/ui-style.md` |
| NFR-U3 | Errors are understandable. | Every error has the form `{ error: { code, message, details } }`; field errors appear next to the field; destructive actions ask for confirmation; every page has loading, empty and error states. | Integration tests (error format); frontend unit tests |

### Portability, demo and maintainability (P, M)

| ID | Requirement | Criterion | Verified by |
|---|---|---|---|
| NFR-P1 | The demo runs anywhere, without travel. | Node.js 22 and Docker (PostgreSQL 17) are enough; the seeds create demo accounts and missions around one city. No external service is needed except the OpenStreetMap tiles; places are chosen on the map, with no GPS (A-22). | README run instructions; CI runs the whole suite from scratch |
| NFR-P2 | Data are persistent. | Accounts, missions, participations, progress and notifications are stored in PostgreSQL through versioned migrations. | Integration tests on a real database |
| NFR-M1 | The code is modular. | One backend module per area; a module reaches another only through its public `index.ts`, ports or events (ESLint rule `local/module-boundaries`). | `npm run lint` in CI |
| NFR-M2 | Quality is checked at every change. | CI runs lint, type check, unit, integration and E2E tests (at least 10 E2E, one of them an authorization case) on every PR; SonarCloud's quality gate must pass. | GitHub Actions; SonarCloud report (DOC-SONAR) |
| NFR-E1 | Lists stay fast. | Every list is paginated (at most 100 items per page); search and map queries use indexes on status, visibility and position. | Integration tests; migrations |

## 2. Domain requirements

Rules of the domain that every part of the system must respect. They come from the brief and from the assumptions that resolve its ambiguities (rationale in `assumptions.md`).

| ID | Rule | Source |
|---|---|---|
| DOM-01 | Roles are guest, user and admin; author, participant and team roles are relations of a user with a mission or a team. | A-01 |
| DOM-02 | A mission moves only DRAFT → PUBLISHED → CLOSED → ARCHIVED. Only a draft can be deleted; archiving needs nobody still playing. | A-05 |
| DOM-03 | After the first acceptance only title, teaser, description and conditions change; capacity only grows; visibility only widens. | A-06 |
| DOM-04 | A secret mission always has a time limit (1 minute to 7 days); a place has both coordinates; a team mission has consistent sizes (1 ≤ min ≤ max ≤ 6, contributors ≤ min); 1 to 3 attempts; objectives worth 0 to 100 points. | A-11, A-13, A-20, data model M1–M5, O1 |
| DOM-05 | Before acceptance a secret mission shows only its preview. | A-07 |
| DOM-06 | Objectives are verified by self-check, by a typed answer (at most 5 wrong tries), or by the author's review of a text or image proof. | A-10 |
| DOM-07 | A participation ends completed, failed, abandoned or expired, following one state machine. | A-11 |
| DOM-08 | Points are awarded once, on completion, through the points ledger; secret missions are worth 1.5 times; in a team every contributor gets the full points. | A-12 |
| DOM-09 | A team mission is accepted by the team admin; progress is shared; completion also needs the minimum number of contributors; a user plays a mission at most once at a time, alone or in one team. | A-20 |
| DOM-10 | A user may try a mission again after abandoning, expiring or failing, within the attempts, never after completing; authors cannot accept their own missions. Withdrawal is final and counts as an attempt. | A-13, A-14 |
| DOM-11 | Capacity counts active, submitted and completed participations (teams, for team missions). A full mission has a first-come, first-served waitlist; a freed slot is offered for 15 minutes and the claim is the acceptance. | A-18 |
| DOM-12 | Invitations exist only for restricted missions; one per mission and invitee; accepting grants access without accepting the mission; revoking removes it. | A-17 |
| DOM-13 | A restricted mission is visible to its author, the admins and its allow-list; a manual grant and an invite grant are independent. | A-16 |
| DOM-14 | A team has a unique name among active teams and at most 6 members; the admin hands over the role before leaving; the last member disbands it. | A-19 |
| DOM-15 | Categories are a fixed list of six; a place is chosen on the map. | A-22, A-23 |
