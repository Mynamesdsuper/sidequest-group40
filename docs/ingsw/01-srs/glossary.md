# Glossary

> **Owner:** P1 – Vincenzo Pio Lubrano · **Task:** DOC-SRS (due 2027-02-21)
> **Appendix C items covered:** SRS – glossary.
> **Status:** DRAFT (30 Dec 2026), written while R01, R02 and R07 are delivered and the other requirements are in development. After the FREEZE (4 Feb 2027) every entry is checked against the delivered application.
> **Sources:** `docs/reference/requirements.md`, `docs/decisions/assumptions.md` (A-xx), `docs/design/data-model.md`.

The terms are those used in the brief, in the user interface and in the code. The code name is in `code font` when it differs from the plain word. The terms are grouped by area, and listed alphabetically inside each group.

## People and roles

| Term | Meaning |
|---|---|
| **Admin** (`ADMIN`) | A user who is also a moderator of the platform (A-01, A-04). An admin lists, suspends and reactivates users, promotes and demotes other admins (never themself), and closes or archives any mission. |
| **Author** | The user who created a mission. Only the author edits, publishes, deletes, duplicates the mission and manages its allow-list and invitations. The author cannot accept their own mission (A-13). |
| **Contributor** | A team member who has at least one objective approved in a team participation. A team mission is completed only with at least *minContributors* distinct contributors (A-20). |
| **Guest** (`GUEST`) | Someone who uses the application without logging in. A guest can explore published public missions and see public profiles, but cannot accept missions. |
| **Invitee** | The user who receives an invitation, to a restricted mission (R08) or to a team (R10). |
| **Participant** | A user who has accepted a mission, alone or as a member of a team. |
| **Team admin** (`TEAM_ADMIN`) | The member who manages a team: invites and removes members, renames the team, accepts missions for the team. The creator of a team is its first team admin (A-19). |
| **Team member** (`MEMBER`) | A user who belongs to a team without being its admin. |
| **User** (`USER`) | A registered person with an account: email, password, nickname and an optional profile. |

## Accounts and access

| Term | Meaning |
|---|---|
| **Account status** | `ACTIVE` or `SUSPENDED`. A suspended user cannot log in, every session ends, and their published missions are closed (A-04). |
| **Nickname** | The public name of a user: 3 to 30 letters, digits or underscores, unique without regard to case. Users find each other by nickname (invitations, allow-list, teams). |
| **Private profile** | What only the user and the admins see: email and full name (A-03). |
| **Public profile** | What everybody sees: nickname, avatar, bio, city and total points (A-03). |
| **Session** | The time during which a login token is valid: at most 2 hours, and it ends earlier at logout, password change or suspension (A-02). |
| **Token** (JWT) | The proof of login sent with every request. It contains the user id and the token version. |
| **Token version** (`tokenVersion`) | A number stored with each user and written into every token. Logout, password change and suspension increase it, so every older token stops working: a real logout on the server (A-02). |

## Missions

| Term | Meaning |
|---|---|
| **Allow-list** (`MissionAccess`) | The users who may see a restricted mission besides its author and the admins. A user is added by the author (*manual* grant) or by accepting an invitation (*invite* grant). The two grants are separate: removing one keeps the other (A-16, MA1). |
| **Approximate location** | The position of a secret mission shown before acceptance: rounded to about 1 km, drawn on the map as an area, not as a pin (A-07). |
| **Category** | One of six fixed kinds of mission: Exploration, Puzzle, Culture, Photography, Creative challenge, Outdoor (A-23). |
| **Conditions** | Optional free text written by the author about who may take part, or how (for example, "bring a camera"). |
| **Duplicate** | A new draft copied from an existing mission, objectives included. It is the only way to "reopen" an archived mission (A-13). |
| **Location** | The optional place of a mission: latitude, longitude and a place name, chosen by clicking on the map. There is no address search and no GPS check (A-22). |
| **Mission** | A challenge created by an author: title, teaser, description, category, objectives, optional place and conditions, a mode and a visibility. |
| **Mission lifecycle** | The states of a mission (A-05): **Draft** (being written, visible only to the author), **Published** (open to acceptances), **Closed** (no new acceptances; running ones continue), **Archived** (hidden from explore, still in the history of the author and of past participants). Only a draft can be deleted. |
| **Mode** | `ORDINARY` or `SECRET_TIMED`. |
| **Objective** | One task of a mission, with a title, a description, a verification type and its points (0–100, default 10). |
| **Ordinary mission** (`ORDINARY`) | A mission whose objectives everybody who can see it may read. A time limit is optional. |
| **Preview** | What a user sees of a secret mission before accepting it: title, teaser, category, time limit, number of objectives, total points, approximate location, participation type and conditions. The objectives are never sent (A-07). |
| **Restricted mission** (`RESTRICTED`) | A mission visible only to its author, the admins and its allow-list. Anybody else receives "not found", so they cannot even tell that it exists (A-16). |
| **Public mission** (`PUBLIC`) | A mission visible to everybody, guests included, once published. |
| **Secret timed mission** (`SECRET_TIMED`) | A mission whose objectives are revealed only on acceptance, when its countdown starts. It always has a time limit, and it is worth 1.5 times its points (A-07, A-12). |
| **Teaser** | A short sentence that presents a mission in lists and on the map; for a secret mission it is the main clue. |
| **Time limit** | How long a participant has to complete the mission after accepting it: from 1 minute to 7 days. Required for secret missions, optional for ordinary ones (A-11). |
| **Version** | A number stored with a mission and increased at each change. An edit must send the version it read; if someone changed the mission meanwhile, the edit is refused and the author reloads it (optimistic locking, A-06). |
| **Visibility** | `PUBLIC` or `RESTRICTED`. After the first acceptance it can only widen, from restricted to public (A-06). |

## Playing a mission

| Term | Meaning |
|---|---|
| **Acceptance** | The moment a user (or a team admin, for the team) takes a mission. It occupies a slot, counts as an attempt, starts the countdown and reveals the objectives of a secret mission. |
| **Attempt** | One participation in a mission. A mission allows 1 to 3 attempts per user (`maxAttempts`); a new attempt is possible after abandoning, expiring or failing, never after completing (A-13). |
| **Countdown** | The remaining time shown to the participant. It is computed from the deadline and the server time, so reloading, changing device or moving the local clock does not change it (A-08). |
| **Deadline** (`deadlineAt`) | Acceptance time plus time limit, fixed by the server at acceptance. |
| **Grace period** | 10 seconds after the deadline during which a submission still counts, to absorb network delay (A-09). |
| **Participation outcome** | The state of a participation (A-11): **Active** (playing), **Submitted** (everything sent, waiting for the author's review), **Completed** (all objectives approved: points awarded), **Failed** (rejections after the deadline, or answer attempts used up), **Abandoned** (the participant withdrew), **Expired** (the deadline passed with objectives still to send). |
| **Proof** | What a participant sends for an objective: a text or an image (JPEG, PNG or WebP, at most 5 MB). Images are private: only the participants, the author and the admins can open them (A-25). |
| **Review** | The author's verdict on a text or image proof: approved, or rejected with a reason. A rejected objective can be sent again while time remains (A-10). |
| **Server clock** (`Clock`) | The only source of time for every decision: acceptance, deadline, expiry, offers. Never the user's device (A-08). |
| **Verification type** | How an objective is checked (A-10): **Self** (`SELF`, approved as soon as the participant marks it), **Answer** (`ANSWER`, a typed answer compared, without regard to case and spaces, with the stored one; at most 5 wrong tries), **Text proof** (`TEXT_PROOF`) and **Image proof** (`IMAGE_PROOF`), both reviewed by the author. |
| **Withdrawal** | Abandoning a participation: confirmed, final, it counts as an attempt and frees the slot (A-14). |

## Capacity and waitlist

| Term | Meaning |
|---|---|
| **Capacity** (`maxParticipants`) | The most participations a mission can have at the same time; empty means unlimited. For a team mission it counts teams (A-18). |
| **Claim** | The waitlisted user's confirmation of an offer. It is the real acceptance: the countdown of a secret mission starts only then (A-18). |
| **Offer** | When a slot frees up, the first user on the waitlist receives it and has 15 minutes to claim it; then it passes to the next one (A-18). |
| **Slot** | One place in a mission. Active, submitted and completed participations hold a slot; abandoned, expired and failed ones free it. |
| **Waitlist** | The first-come, first-served queue of users waiting for a slot of a full mission (A-18). |

## Teams

| Term | Meaning |
|---|---|
| **Disband** | What happens to a team when its last member leaves. The team is kept, marked as disbanded, because its past participations refer to it, and its name can be used again (A-19). |
| **Shared progress** | In a team participation the objectives are one state shared by all members: what one member sends, the others see (A-20). |
| **Team** | A named group of 1 to 6 users, with one team admin. A user can belong to several teams (A-19). |
| **Team mission** (`TEAM`) | A mission played by teams instead of single players, with a minimum and maximum team size and a minimum number of contributors (A-20). |
| **Team participation** | A team's participation in a team mission. It is accepted by the team admin, and the team must have at least the minimum size. |

## Live updates and notifications

| Term | Meaning |
|---|---|
| **Live update** | A change that reaches the open page without reloading it, over a Socket.IO connection. |
| **Notification** | A message stored for a user about an event that concerns them (acceptance, change of state, review, invitation, offer, team change). It appears live with an unread badge and can be read later (A-15). |
| **Presence** | Which members of a team are connected now, shown during a team participation (A-21). |
| **Sequence number** (`seq`) | The order number of each change of a team participation. A page applies only the next number; after a gap or a reconnection it reloads the whole state (A-21). |
| **Snapshot** | The whole current state of a team participation with its last sequence number, read after a reconnection (A-21). |

## Points

| Term | Meaning |
|---|---|
| **Mission points** | The sum of the objectives' points, multiplied by 1.5 (rounded) for a secret mission (A-12). |
| **Points ledger** (`PointsLedger`) | The record of every award. Points are written only there, once, when a participation is completed; a user's total is the sum of their entries (A-12). |
| **Total points** | The sum shown in the public profile and in the dashboard. |
