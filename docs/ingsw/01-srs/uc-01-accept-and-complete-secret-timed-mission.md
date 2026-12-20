# UC-01: Accept and complete a secret timed mission

> **Owner:** P2 – Matteo Marino · **Tasks:** DOC-UC01-DRAFT (draft, due 2026-12-20), DOC-UC01 (final, due 2027-02-14)
> **Appendix C items covered:** one structured Cockburn use case (not registration/login).
> **Status:** DRAFT, written before the implementation of R04 and R05. DOC-UC01 aligns it with the delivered application.
> **Sources:** R04 and R05 in `docs/reference/requirements.md`, assumptions A-07 … A-15 and A-25, the state diagram `docs/ingsw/img/participation-state.png`.

## 1. Summary

| Field | Value |
|---|---|
| **Goal in context** | A user discovers a secret mission, accepts it without knowing its objectives, and completes them before the time runs out, to earn the mission points. |
| **Scope** | SideQuest (the whole web application, as a black box) |
| **Level** | User goal |
| **Primary actor** | Participant: a logged-in USER who is not the author of the mission |
| **Supporting actor** | Author: the USER who created the mission and reviews the proofs |
| **Trigger** | The Participant opens a secret timed mission from the list or the map. |
| **Requirements** | R04, R05 |

The use case describes an **individual** mission (`participationType = INDIVIDUAL`). Team participation (R11), the waitlist (R09) and invitations (R08) are separate use cases.

## 2. Stakeholders and interests

| Stakeholder | Interest |
|---|---|
| Participant | Knows enough to decide before accepting; has a fair and reliable countdown; receives the points earned. |
| Author | The objectives stay secret until acceptance; only valid proofs are approved. |
| Other participants | Nobody gains an advantage by reading the objectives early or changing the local clock. |

## 3. Preconditions

1. The Participant is logged in and is not suspended.
2. The mission is `SECRET_TIMED` and `PUBLISHED`, and the Participant is allowed to see it.

The other conditions for accepting (free slots, attempts left) can change at any moment, so the System checks them at step 4.

## 4. Guarantees

**Minimal guarantees** (they hold however the use case ends):
- The objectives are never sent to a user who has not accepted the mission, except to its author and to admins (A-07).
- The deadline is set once, by the server, and the client cannot change it (A-08).
- Points are never awarded for a participation that is not `COMPLETED`, and never twice (A-12).

**Success guarantees:**
- The participation is `COMPLETED` and its end time is stored.
- The Participant has received the mission points: the sum of the objective points, multiplied by 1.5 and rounded (A-12).
- The Participant has been notified of the outcome (A-15).

## 5. Main success scenario

The example mission has one objective verified by an answer (`ANSWER`) and one verified by a photo (`IMAGE_PROOF`).

| Step | Actor | Action | Mockup |
|---|---|---|---|
| 1 | System | Shows the preview: title, teaser, category, time limit, number of objectives, total points, approximate location and conditions. It states that the objectives are secret. | M1 |
| 2 | Participant | Chooses to accept the mission. | M1 |
| 3 | System | Warns that the countdown starts immediately and asks for confirmation. | M2 |
| 4 | Participant | Confirms. The System checks that the mission can be accepted. | M2 |
| 5 | System | Creates the participation as `ACTIVE`, stores the deadline (acceptance time + time limit), notifies the Author, reveals the objectives and shows the countdown. | M3 |
| 6 | Participant | Submits the answer to the first objective. | M3 |
| 7 | System | Checks the answer, approves the objective and updates the progress. | M3 |
| 8 | Participant | Uploads a photo as proof of the second objective. | M4 |
| 9 | System | Checks and stores the photo. Every objective is now submitted, so the participation becomes `SUBMITTED` and waits for the review. | M5 |
| 10 | Author | Opens the proof and approves it. | M6 |
| 11 | System | Marks the participation as `COMPLETED`, awards the points and notifies the Participant. | – |
| 12 | Participant | Opens the result and sees the outcome and the points earned. | M7 |

## 6. Extensions

**At any time while the participation is `ACTIVE`**

- **\*a. The Participant reloads the page or changes device:**
  1. The System sends the stored deadline together with the current server time.
  2. The client shows the correct remaining time. The use case continues from the same step.
- **\*b. The time runs out with objectives still unsubmitted:**
  1. After the deadline and the 10-second grace period, the System marks the participation as `EXPIRED` (A-08, A-09).
  2. The System notifies the Participant and shows the outcome (M8). The use case ends in failure.
- **\*c. The Participant withdraws:**
  1. The System explains that withdrawing is irreversible and counts as an attempt, and asks for confirmation (A-14).
  2. The Participant confirms.
  3. The System marks the participation as `ABANDONED`. The use case ends in failure.

**Acceptance**

- **3a. The Participant cancels:** no participation is created and the countdown does not start. The use case ends.
- **4a. The mission is full:** the System refuses (`MISSION_FULL`) and offers the waitlist (R09). The use case ends.
- **4b. The mission has been closed in the meantime:** the System refuses (`MISSION_NOT_OPEN`). The use case ends.
- **4c. The Participant has no attempts left or is already taking part:** the System refuses (`NO_ATTEMPTS_LEFT` or `ALREADY_PARTICIPATING`). The use case ends.

**Submission**

- **7a. The answer is wrong:**
  1. The System shows that the answer is wrong and how many attempts are left for that objective.
  2. The Participant tries again from step 6.
  - **7a1. It was the fifth wrong answer for that objective:** the System marks the participation as `FAILED` (A-10, A-11). The use case ends in failure.
- **7b, 9b. The submission arrives more than 10 seconds after the deadline:** the System refuses it (`DEADLINE_PASSED`) and continues from \*b.
- **9a. The file is not a JPEG, PNG or WebP image, or is larger than 5 MB:** the System refuses it and explains the limits (A-25). The Participant chooses another file from step 8.

**Review**

- **10a. The Author rejects the proof and gives a reason:**
  - **10a1. Time remains:** the participation returns to `ACTIVE`. The System notifies the Participant and shows the reason. The Participant submits a new proof from step 8 (A-10).
  - **10a2. The deadline has passed:** the System marks the participation as `FAILED` and notifies the Participant (A-11). The use case ends in failure.
- **10b. The Author reviews after the deadline and approves:** the proof arrived in time, so the review is still valid (A-09). The use case continues from step 11.

## 7. Variations

- **Verification types.** An objective can also be `SELF` (the Participant declares it done and it is approved immediately) or `TEXT_PROOF` (a text, reviewed by the Author like a photo).
- **No review needed.** If every objective is `SELF` or `ANSWER`, the participation goes from `ACTIVE` directly to `COMPLETED`: steps 8–10 do not happen.

## 8. Related information

- **After a failure:** following `EXPIRED`, `FAILED` or `ABANDONED`, the Participant may accept the mission again if attempts remain and it is still `PUBLISHED`. It is a new participation, with a new deadline (A-13).
- **Performance:** the countdown is updated every second on the client, without calling the server each time.
- **Mockups:** `docs/ingsw/01-srs/mockups.md`.
