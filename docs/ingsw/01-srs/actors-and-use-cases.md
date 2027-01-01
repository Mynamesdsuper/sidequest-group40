# Actors and use cases

> **Owner:** P1 – Vincenzo Pio Lubrano · **Task:** DOC-SRS (due 2027-02-21)
> **Appendix C items covered:** SRS – actors, and a use case diagram covering **all** the use cases of R01–R12.
> **Status:** DRAFT (30 Dec 2026). The diagram is drafted in PlantUML (`docs/uml/use-cases.puml`) and is redrawn in Visual Paradigm before the delivery, exported to `docs/ingsw/img/use-cases-<n>.png`. The PNGs in the folder now are the PlantUML export. The use cases of the requirements still in development come from the frozen contracts (`docs/design/module-contracts.md`); after the FREEZE (4 Feb 2027) the list is checked against the delivered application.
> **Sources:** `docs/reference/requirements.md`, `docs/decisions/assumptions.md`, `docs/design/module-contracts.md`. Terms: `glossary.md`.

## 1. Actors

| Actor | Kind | Description | Generalization |
|---|---|---|---|
| **Guest** | primary, human | Someone not logged in. Explores public published missions and public profiles; can sign up or log in. | — |
| **User** | primary, human | A logged-in person with an account. Everything a guest can do, plus creating and playing missions, teams, notifications. | specializes Guest |
| **Author** | primary, human | A user in the role of creator of a mission. | specializes User |
| **Participant** | primary, human | A user who plays a mission they accepted, alone. | specializes User |
| **Team member** | primary, human | A user who belongs to a team and plays its team missions. | specializes User |
| **Team admin** | primary, human | The team member who manages the team and accepts missions for it. | specializes Team member |
| **Invitee** | primary, human | A user who received an invitation to a restricted mission. | specializes User |
| **Admin** | primary, human | A user who moderates the platform (A-04). | specializes User |
| **Server clock** | secondary, system | The passing of time on the server (`Clock`): deadlines and offer holds expire without any user action (A-08, A-18). | — |

**Why these actors.** The roles are the minimal set of A-01. Author, participant, invitee and the team roles are not different accounts: they are *roles* that the same user takes for a given mission or team, and the authorization rules are written in terms of these roles (for example "only the author can publish"). Showing them as specialized actors makes those rules visible in the diagram. The server clock is an actor because three use cases start by time alone, and the brief insists that time comes from the server.

**Not actors.** OpenStreetMap only serves the map tiles: it is not part of any use case's goal, so it is listed as an external service in the architecture (DOC-ARCH), not here. There is no geocoding service and no GPS (A-22).

## 2. Use case diagram

One diagram with 60 use cases cannot be read on a page, so it is drawn in **five views** of the same model. View 0 shows the actors and their generalizations; views 1–4 show the use cases, grouped in one package per requirement. Together they cover **every** use case of section 3, with the same IDs. A use case that links two views is drawn in both, marked with the view where it belongs (for example R07.2 in view 3, because accepting or revoking an invitation grants or removes access).

| View | Requirements | Image |
|---|---|---|
| 0 Actors | all | ![View 0](../img/use-cases-0-actors.png) |
| 1 Accounts and missions | R01, R02, R07 | ![View 1](../img/use-cases-1-accounts-missions.png) |
| 2 Exploring and playing | R03, R04, R05, R09 | ![View 2](../img/use-cases-2-play.png) |
| 3 Personal area and invitations | R06, R08 | ![View 3](../img/use-cases-3-personal-invitations.png) |
| 4 Teams | R10, R11, R12 | ![View 4](../img/use-cases-4-teams.png) |

*Source: `docs/uml/use-cases.puml` (one `@startuml` block per view).*

Relations used:
- **«include»**: the base use case always performs the included one. Example: claiming an offer always performs the acceptance (R09.4 → R04.1).
- **«extend»**: the extension happens only under the condition written next to the arrow. Example: joining the waitlist extends the acceptance when the mission is full (R09.2 → R04.1); completing a mission extends the last approval (R05.6).
- **Generalization** between actors: the specialized actor does everything the general one does. A user can do what a guest does; a team admin can do what a team member does.

## 3. Use cases

The **Status** column says whether the use case is in the delivered code on the date of the draft. The use case written in Cockburn form (`uc-01-accept-and-complete-secret-timed-mission.md`, P2) covers R04.1, R04.2, R05.1–R05.4 and R05.6 for a secret timed mission.

### R01 Accounts, access, profile

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R01.1 | Sign up | Guest | Email, nickname, password; logs in at once. Rate-limited. | done |
| R01.2 | Log in | Guest | Email and password. A suspended account gets the same answer as wrong credentials (no enumeration). | done |
| R01.3 | Log out | User | Ends every session of the user on the server (A-02). | done |
| R01.4 | Edit own profile | User | Nickname, full name, bio, city, avatar URL. | done |
| R01.5 | Change password | User | Needs the current password; ends every other session. | done |
| R01.6 | View a public profile | Guest | Nickname, avatar, bio, city, total points (A-03). | done |
| R01.7 | Search users | Admin | By nickname or email, by status. | done |
| R01.8 | Suspend or reactivate a user | Admin | Never themself. «include» R02.6 *Close mission* for each of the user's published missions (A-04). | done |
| R01.9 | Promote or demote an admin | Admin | Never themself. | done |

### R02 Mission creation and publication

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R02.1 | Create a mission | User (becomes Author) | Saved as a draft, with its objectives. | done |
| R02.2 | Choose the place on the map | Author | «extend» R02.1 and R02.3, when the mission has a place (A-22). | done |
| R02.3 | Edit a mission | Author | Free while nobody accepted it; afterwards only some fields (A-06). | done |
| R02.4 | Publish a mission | Author | A draft with at least one objective. | done |
| R02.5 | Delete a draft | Author | Only drafts (A-05). | done |
| R02.6 | Close a mission | Author, Admin | No new acceptances; running ones continue. | done |
| R02.7 | Archive a mission | Author, Admin | Only when nobody is still playing (A-05). | done |
| R02.8 | Duplicate a mission | Author | A new draft, objectives included (A-13). | done |
| R02.9 | View my missions | Author | Every state, drafts included. | done |

### R03 Exploration and search

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R03.1 | Explore missions in a list | Guest | Published missions the viewer may see (A-16). | planned |
| R03.2 | Explore missions on the map | Guest | Markers in the visible area; secret missions as an approximate area. | planned |
| R03.3 | Search and filter missions | Guest | Keyword, category, availability, mode, participation type (A-24). «extend» R03.1 and R03.2. | planned |
| R03.4 | View a mission | Guest | Full detail, or the preview of a secret mission (A-07). | done (detail), planned (explore pages) |

### R04 Acceptance and timed missions

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R04.1 | Accept a mission | Participant | Not one's own; within attempts and capacity. Fixes the deadline; reveals the objectives of a secret mission. | planned |
| R04.2 | Follow the remaining time | Participant | Countdown from server time (A-08). | planned |
| R04.3 | Expire a participation | Server clock | The deadline passed with objectives still to send (A-11). | planned |

### R05 Progress, proofs and completion

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R05.1 | Mark an objective as done | Participant | Self-verified objectives (A-10). | planned |
| R05.2 | Answer an objective | Participant | Immediate verdict; at most 5 wrong tries. | planned |
| R05.3 | Send a proof | Participant | Text or image, until the deadline plus the grace period (A-09, A-25). | planned |
| R05.4 | Review a proof | Author | Approve, or reject with a reason. | planned |
| R05.5 | Abandon a participation | Participant | Confirmed and final; frees the slot (A-14). | planned |
| R05.6 | Complete a mission | Participant | Not started by the actor: it «extend»s R05.1, R05.2, R05.4 and R11.2 when the last objective is approved (and, for a team, with enough contributors), and awards the points once (A-12). | planned |

### R06 Personal area and live notifications

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R06.1 | View the personal dashboard | User | Created missions, participations, waitlist entries, points, with their status. | planned |
| R06.2 | Receive a live notification | User | Without reloading the page; unread badge (A-15). | done (connection), planned (producers) |
| R06.3 | Read and mark notifications | User | Paginated list; mark one or all as read. | planned |

### R07 Restricted visibility

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R07.1 | Restrict a mission | Author | Visibility RESTRICTED, set in R02.1 or R02.3; afterwards only widens (A-06). | done |
| R07.2 | Manage the allow-list | Author | Add by nickname, remove a manual grant (A-16, MA1). | done |
| R07.3 | Open a restricted mission | User | With access: the mission; without: "not found", as if it did not exist. | done |

### R08 Invitations

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R08.1 | Invite a user to a restricted mission | Author | By nickname; re-inviting reopens a declined or revoked invitation (A-17). | planned |
| R08.2 | See the status of the invitations | Author | Pending, accepted, declined, revoked. | planned |
| R08.3 | Revoke an invitation | Author | «include» the removal of the invite grant (R07.2); a participation already started continues. | planned |
| R08.4 | Accept or decline an invitation | Invitee | Accepting «include» R07.2's grant: the invitee can see the mission. It does not accept the mission. | planned |

### R09 Capacity and waitlist

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R09.1 | Set the capacity | Author | Part of R02.1 and R02.3; after the first acceptance it can only grow (A-06). | done |
| R09.2 | Join the waitlist | Participant | «extend» R04.1 when the mission is full (A-18). | planned |
| R09.3 | Leave the waitlist | Participant | At any time. | planned |
| R09.4 | Claim an offer | Participant | Within 15 minutes; «include» R04.1, so a secret countdown starts only now. | planned |
| R09.5 | Expire an offer | Server clock | The hold ended: the offer passes to the next user. | planned |

### R10 Exploration teams

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R10.1 | Create a team | User (becomes Team admin) | Unique name among active teams (A-19). | done |
| R10.2 | Rename a team | Team admin | | done |
| R10.3 | Invite a member | Team admin | By nickname; at most 6 members. | done |
| R10.4 | Accept or decline a team invitation | Invitee | | done |
| R10.5 | Leave a team | Team member | The last member disbands it; an admin must first hand over the role. | done |
| R10.6 | Remove a member | Team admin | | done |
| R10.7 | Hand over the admin role | Team admin | | done |

### R11 Team participation

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R11.1 | Accept a mission for the team | Team admin | The team has at least the minimum size (A-20). | planned |
| R11.2 | Contribute to a team objective | Team member | Shared progress; concurrent sends are serialized (A-20). | planned |
| R11.3 | Join the waitlist for the team | Team admin | «extend» R11.1 when the mission is full. | planned |
| R11.4 | Abandon the team participation | Team admin | | planned |

### R12 Live cooperative updates

| ID | Use case | Actors | Notes | Status |
|---|---|---|---|---|
| R12.1 | Follow the team progress live | Team member | Changes applied in order, by sequence number (A-21). | planned |
| R12.2 | See who is online | Team member | Presence of the members. | planned |
| R12.3 | Resume after a reconnection | Team member | «include» in R12.1: after a gap or a reconnection the page reloads the whole state. | planned |

## 4. Summary

| Requirement | Use cases | Main actors |
|---|---|---|
| R01 | 9 | Guest, User, Admin |
| R02 | 9 | Author, Admin |
| R03 | 4 | Guest |
| R04 | 3 | Participant, Server clock |
| R05 | 6 | Participant, Author |
| R06 | 3 | User |
| R07 | 3 | Author, User |
| R08 | 4 | Author, Invitee |
| R09 | 5 | Participant, Author, Server clock |
| R10 | 7 | Team admin, Team member, Invitee |
| R11 | 4 | Team admin, Team member |
| R12 | 3 | Team member |
| **Total** | **60** | |
