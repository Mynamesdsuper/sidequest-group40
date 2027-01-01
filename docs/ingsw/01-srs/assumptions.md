# Assumptions: how the ambiguities of the brief were resolved

> **Owner:** P1 – Vincenzo Pio Lubrano · **Task:** DOC-SRS (due 2027-02-21)
> **Appendix C items covered:** SRS – rationale of the assumptions that resolve the ambiguities of the brief.
> **Status:** DRAFT (30 Dec 2026).
> **Sources:** `docs/decisions/assumptions.md` (the 26 assumptions A-01 … A-26, ratified at the kickoff of 23 Nov 2026, `docs/meetings/2026-11-23.md`); `docs/reference/requirements.md`.

The full list of assumptions, with a one-line rationale each, is `docs/decisions/assumptions.md`; any change to it goes through a contract-change agreed by the three members. This chapter explains the **reasoning** behind the eight ambiguities that the brief explicitly asks to resolve, and then the other choices that shape the requirements. For each one: the question, the options we considered, the decision, and why.

## 1. The eight ambiguities named in the brief

### 1.1 Editing a mission with active participants (A-06)
- **Question.** What may an author change once somebody is playing?
- **Options.**
  1. Forbid every change.
  2. Allow every change.
  3. Allow only the changes that cannot alter a game already started.
- **Decision: option 3.** Before the first acceptance everything can change. Afterwards:
  - only title, teaser, description and conditions can change;
  - objectives, mode, time limit, participation type, team sizes and attempts are locked;
  - capacity can only grow, and visibility can only widen.

  An edit and an acceptance arriving together are serialized: the mission has a version number, and its row is locked during the check.
- **Why.** Option 1 makes a typo impossible to fix. Option 2 lets the author change the rules under the players' feet, for example by removing an objective someone already sent. Option 3 keeps the presentation editable and the "contract" with the players fixed. The two exceptions only ever *add* possibilities for players, never remove them.

### 1.2 Reopening or repeating a mission (A-05, A-13)
- **Question.** Can a closed mission be opened again? Can a user play a mission twice?
- **Options.**
  - For missions: reopen a closed mission, or keep the lifecycle one-way.
  - For players: one attempt only, unlimited attempts, or a limited number.
- **Decision.**
  - The lifecycle is one-way: DRAFT → PUBLISHED → CLOSED → ARCHIVED. A closed or archived mission is "reopened" by **duplicating** it as a new draft.
  - A player has 1 to 3 attempts, chosen by the author. A new attempt is possible after abandoning, expiring or failing, never after completing. Authors cannot accept their own missions.
- **Why.**
  - A one-way lifecycle keeps the history of past participants valid: the mission they played does not change. A copy gives the author a fresh start without rewriting that history.
  - Limited attempts let a player recover from a bad try without allowing "farming" of points. Completing ends the attempts, because points are awarded once (A-12).

### 1.3 Proofs sent just before the deadline (A-08, A-09)
- **Question.** A proof sent one second before the deadline may arrive after it. Does it count?
- **Options.**
  1. The server time of arrival, strictly.
  2. The time written by the client.
  3. The server time, plus a fixed grace period.
- **Decision: option 3**, with a grace period of 10 seconds.
  - Every time is the server's (`Clock`).
  - The deadline is fixed at acceptance.
  - A submission counts if it arrives by the deadline plus 10 seconds; later it is refused with `DEADLINE_PASSED`.
  - The author may review it later.
- **Why.** Option 2 lets anybody cheat by changing their clock, which is exactly what the brief forbids. Option 1 punishes slow networks. A small, documented grace period is fair, gives the same result every time, and is easy to test with a test clock.

### 1.4 The meaning of withdrawal (A-14)
- **Question.** What happens when a participant gives up?
- **Options.**
  - A pause that can be resumed.
  - A silent "do nothing until expiry".
  - An explicit, final abandonment.
- **Decision.** Abandoning is an explicit, confirmed and final action. The participation becomes ABANDONED, the attempt is used, and the slot is freed for others (or for the waitlist).
- **Why.**
  - A pause would let a player stop the timer of a secret mission, which breaks R04.
  - Waiting for expiry would keep a slot busy for nothing, which matters with capacity (R09).
  - Counting the attempt stops a player from abandoning just to see the secret objectives and then retrying with a fresh timer.

### 1.5 Visibility of personal data (A-03)
- **Question.** What does a user's profile show to others?
- **Decision.**
  - The public profile shows nickname, avatar, bio, city and total points.
  - Email and full name are visible only to the user and to the admins.
- **Why.** This is **data minimization**: other users need a name to recognize someone (invitations and teams use the nickname) and the points to compare. They do not need to contact someone outside the platform. Admins see more because they must be able to act on abuse.

### 1.6 Scoring criteria (A-12)
- **Question.** How many points does a mission give, and when?
- **Decision.**
  - Each objective is worth 0 to 100 points (10 by default), and the mission is worth their sum.
  - A secret mission is worth 1.5 times, rounded, because the player accepts without knowing the objectives.
  - Points are written **once**, when the participation is completed, as an entry in a points ledger. A user's total is the sum of their entries, and no other total is stored.
  - In a team, every member who contributed at least one approved objective gets the full points.
- **Why.**
  - A ledger is auditable and prevents double awards: the table has a unique key on (user, participation), so a second award for the same participation is refused by the database.
  - The secret bonus rewards the risk.
  - Giving full points to every contributor avoids arguments about who did more, and the minimum number of contributors (A-20) stops one member from doing everything alone.

### 1.7 Concurrent invitations and access (A-16, A-17, A-18)
- **Question.** What happens with several invitations to the same person, with invitations revoked after being accepted, and with many users competing for the last slot?
- **Decision.**
  - **Invitations:**
    - one invitation per mission and invitee;
    - re-inviting after a decline or a revocation reopens the same invitation;
    - a second pending invitation is refused;
    - accepting an invitation gives **access**, but it does not accept the mission and does not reserve a slot;
    - revoking removes the access, and a participation already started continues.
  - **Access:** the allow-list keeps one row per source (manual or invite), so removing one keeps the other.
  - **The last slot:** the mission row is locked while the slots are counted, so one user gets it and the others get `MISSION_FULL` and the offer of the waitlist.
- **Why.**
  - Separating access from acceptance keeps the waitlist fair: an invitation does not jump the queue.
  - Separate sources stop an invitation withdrawal from cancelling a manual decision of the author.
  - A row lock is the simplest way to serialize the race inside the database, and it can be tested with parallel requests.

### 1.8 Consistency of team progress (A-20, A-21)
- **Question.** Several members work on the same shared progress, from different phones, sometimes offline. How does everybody see the same state?
- **Decision.**
  - **On the server:**
    - every change of a team participation is saved together with a strictly increasing sequence number;
    - two members sending the same objective together are serialized with a version number: the second gets a conflict and the latest state;
    - the server sends a change only after saving it.
  - **On each page:** the page applies only the next sequence number. After a gap or a reconnection it reloads the whole state and goes on.
- **Why.** Ordering by sequence number gives every member the same history, in the same order. Reloading the full state after a gap is simpler and safer than trying to merge missing pieces. Sending only after the commit means a page never shows a change that was then rolled back.

## 2. Other choices that shape the requirements

| Topic | Decision | Why | ID |
|---|---|---|---|
| Logout | A real logout on the server: each user has a token version, and logout, password change and suspension increase it. | Tokens are stateless; without a version an old token would stay valid until it expires. | A-02 |
| Admin powers | List, suspend, reactivate, promote and demote users (never oneself); close or archive any mission. Suspension closes the user's published missions. | A concrete meaning for "platform managers"; a suspended author must not keep collecting participants. | A-04 |
| Secret preview | Before acceptance: title, teaser, category, time limit, number of objectives, total points, approximate place, participation type, conditions. Never the objectives. | Enough to decide (R03) without revealing the secret (R04). | A-07 |
| Verification | Self-check, typed answer (normalized, at most 5 wrong tries), or the author's review of a text or image proof. | Covers games with and without a human judge; answers are never stored in clear. | A-10 |
| Restricted missions | Hidden missions answer 404, never 403. | A 403 would tell that the mission exists. | A-16 |
| Waitlist | First come, first served; a freed slot is offered for 15 minutes and must be claimed. | The claim is the acceptance, so a secret timer never starts while the user is away. | A-18 |
| Teams | At most 6 members; the admin hands over the role before leaving; the last member disbands the team. | No team is ever left without an admin. | A-19 |
| Place and demo | A place is chosen by clicking on the map; no geocoding, no GPS. | The demo must work without travel and without external services. | A-22 |
| Search | Keyword, category, availability, mode, participation type, map area. | The minimum filters of the brief, plus those needed by secret and team missions. | A-24 |
| Validation | One hand-written validator for every input, with the same limits as the database. | One mechanism to explain and test, and no extra library to justify (course alignment, ADR 0006). | A-26 |
