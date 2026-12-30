# Personas

> **Owner:** P1 – Vincenzo Pio Lubrano · **Task:** DOC-SRS (due 2027-02-21)
> **Appendix C items covered:** SRS – personas.
> **Status:** DRAFT (30 Dec 2026). The personas are imaginary; they are used to check that the use cases and the non-functional requirements cover real needs.
> **Sources:** `actors-and-use-cases.md` (use case IDs), `nfr-and-domain.md` (NFR IDs).

Four personas cover the four main ways of using SideQuest: creating missions, playing them alone, playing in a team, and keeping the platform in order. Each one lists the use cases their scenario walks through, so a missing need would show up as a scenario step with no use case.

## 1. Giulia, the organizer (Author)

| | |
|---|---|
| **Who** | 34, works for a small cultural association in Naples that runs guided walks. |
| **Device** | Laptop at the office to prepare the missions; phone on the day of the event. |
| **Tech skills** | Comfortable with web forms and online maps, no programming. |
| **Goal** | Turn the association's walks into missions that visitors can play on their own, and run private missions for school groups. |
| **Frustrations** | Changing a detail after people started; not knowing who is taking part; having to check every photo by hand at the end of the day. |

**Scenario.** Giulia creates a mission about the old port: she writes the teaser, picks the category Culture, adds four objectives (one is a riddle with a typed answer, one asks for a photo) and clicks on the map to set the meeting point (R02.1, R02.2). She saves it as a draft and publishes it in the evening (R02.4). After the first visitors accept it, she notices a typo in the description and fixes it; the objectives stay locked, so nobody's game changes (R02.3, A-06). For a school class she duplicates the mission, makes the copy restricted and adds the teacher's nickname to the allow-list, then sends invitations to the students (R02.8, R07.1, R07.2, R08.1). During the day she reviews the photo proofs from her phone (R05.4), and in the evening she closes the mission (R02.6).

**What she needs from the system.** Clear lifecycle states and confirmations before closing or deleting (NFR-U3); edits that cannot break running games (DOM-03); private missions that strangers cannot find (NFR-S5); a review list usable on a phone (NFR-U1).

## 2. Marco, the player (Participant)

| | |
|---|---|
| **Who** | 22, university student, new in the city. |
| **Device** | Phone, often on a slow mobile connection. |
| **Tech skills** | High; he would gladly try to cheat the timer. |
| **Goal** | Discover the city with short challenges, collect points, compare them with friends. |
| **Frustrations** | Pages that need reloading; timers that "jump"; losing a game because the network was slow at the last second. |

**Scenario.** Marco opens the map near the station and filters for secret missions in the Puzzle category (R03.2, R03.3). He reads the preview of a 30-minute mission: he sees the time limit, the number of objectives and the points, but not the objectives (R03.4, A-07). He accepts it, the countdown starts and the objectives appear (R04.1, R04.2). Halfway he reloads the page on purpose and moves his phone's clock forward: the remaining time does not change, because it comes from the server (NFR-T1). He answers the riddle, sends a photo with 5 seconds left, which still counts thanks to the grace period (R05.2, R05.3, A-09), and gets a live notification when Giulia approves it (R06.2). The mission is completed and his total points grow (R05.6, R01.6).

**What he needs from the system.** A countdown that cannot be extended (NFR-T1, NFR-T2); no secret objective before acceptance, even in the network traffic (NFR-S4); notifications without reloading (NFR-R1); every flow usable at 360 px (NFR-U1).

## 3. Sara and her friends, the team (Team admin and members)

| | |
|---|---|
| **Who** | Sara, 27, and three friends who meet on Saturdays. |
| **Device** | Each one on their own phone, in different parts of the same area. |
| **Tech skills** | Mixed: Sara organizes, the others just want to play. |
| **Goal** | Play together a mission that needs everybody's contribution, each one working on a different objective. |
| **Frustrations** | Two people sending the same objective; not seeing what the others did; a friend whose phone loses the connection and then sees old progress. |

**Scenario.** Sara creates the team "Saturday Explorers" and invites her three friends by nickname; they accept (R10.1, R10.3, R10.4). She accepts a team mission for the team, which needs at least three contributors (R11.1, A-20). The four split up: each one sends a different objective, and everybody sees the progress live, in the right order (R11.2, R12.1). Two of them send the same objective at the same moment: one is saved, the other one gets a clear message and the latest state (NFR-C3). Luca's phone goes offline in the underground; when it reconnects, the page reloads the full state and goes on (R12.3). When the last objective is approved, everybody who contributed gets the points (R05.6, A-12).

**What they need from the system.** One shared, consistent state under concurrency (NFR-C3, DOM-09); ordered live updates and recovery after a disconnection (NFR-R2); presence of the others (R12.2).

## 4. Andrea, the moderator (Admin)

| | |
|---|---|
| **Who** | 40, one of the platform managers. |
| **Device** | Desktop. |
| **Tech skills** | High. |
| **Goal** | Keep the platform safe: stop abusive users and remove inappropriate missions quickly. |
| **Frustrations** | Actions that leave things half done; promoting or suspending himself by mistake. |

**Scenario.** After a report, Andrea searches a user by nickname (R01.7) and suspends them (R01.8): the user is logged out everywhere at once and their published missions are closed (A-02, A-04). He closes and archives an inappropriate mission of another user (R02.6, R02.7). He promotes a trusted user to admin (R01.9). The system does not let him demote or suspend himself (A-04).

**What he needs from the system.** Suspension that takes effect immediately on every device (NFR-S2); admin actions checked on the server, not only hidden in the interface (NFR-S6); consistent results even if two admins act at once (NFR-C4).

## 5. Coverage

| Persona | Requirements walked through |
|---|---|
| Giulia | R02, R05, R07, R08 |
| Marco | R01, R03, R04, R05, R06 |
| Sara and friends | R05, R10, R11, R12 |
| Andrea | R01, R02 |

R09 (capacity and waitlist) is not in a scenario above: it appears when Marco finds a full mission and joins the waitlist (R09.2), then claims the offer he receives (R09.4). This step is left out of his scenario to keep it short.
