# Mockups of UC-01

> **Owner:** P2 – Matteo Marino · **Tasks:** DOC-UC01-DRAFT (draft, due 2026-12-20), DOC-UC01 (final, due 2027-02-14)
> **Appendix C items covered:** mockups of the use case.
> **Status:** DRAFT. Low-fidelity wireframes: they show the content and the structure of each screen, not its graphic style. DOC-UC01 replaces them with screenshots of the real application.
> **Use case:** `docs/ingsw/01-srs/uc-01-accept-and-complete-secret-timed-mission.md`

| Mockup | Screen | Steps of UC-01 |
|---|---|---|
| M1 | Mission preview | 1, 2 |
| M2 | Acceptance confirmation | 3, 4 |
| M3 | Active mission | 5, 6, 7 |
| M4 | Photo proof | 8 |
| M5 | Waiting for review | 9 |
| M6 | Proof review (Author) | 10 |
| M7 | Mission completed | 12 |
| M8 | Time expired | extension \*b |

## M1 – Mission preview

![Mission preview](../img/uc01-m1-preview.png)

The user sees what they need to decide. The objectives are secret: only their number is shown (A-07).

## M2 – Acceptance confirmation

![Acceptance confirmation](../img/uc01-m2-confirm.png)

The countdown starts on acceptance, so the user must confirm.

## M3 – Active mission

![Active mission](../img/uc01-m3-active.png)

The objectives are now visible. The remaining time is computed from the server deadline (A-08). A wrong answer shows the attempts left (extension 7a).

## M4 – Photo proof

![Photo proof](../img/uc01-m4-photo-proof.png)

The accepted formats and the maximum size are shown before the upload (A-25).

## M5 – Waiting for review

![Waiting for review](../img/uc01-m5-waiting.png)

Everything has been submitted: the participation is `SUBMITTED`.

## M6 – Proof review (Author)

![Proof review](../img/uc01-m6-review.png)

The Author approves, or rejects with a reason (A-10).

## M7 – Mission completed

![Mission completed](../img/uc01-m7-completed.png)

The points are the sum of the objective points multiplied by 1.5: (10 + 20) × 1.5 = 45 (A-12).

## M8 – Time expired

![Time expired](../img/uc01-m8-expired.png)

"Try again" is shown only if attempts remain and the mission is still published (A-13).

## Source of the wireframes

The wireframes are written in PlantUML Salt. To regenerate the images, run from the repository root: `java -jar plantuml.jar -o ../img docs/ingsw/01-srs/mockups.md`.

<details>
<summary>PlantUML Salt source</summary>

```plantuml
@startsalt uc01-m1-preview
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications }
  ==
  <b>The Forgotten Courtyard
  Secret timed mission  -  Culture
  ..
  <i>A hidden place in the old town is waiting for you.
  ..
  { Time limit | 60 minutes
    Objectives | 2 (secret until you accept)
    Points | 45
    Location | Old town (approximate)
    Conditions | Wear comfortable shoes }
  ..
  {+ . | . | .
     . | Map with the approximate area | .
     . | . | . }
  ..
  [ Accept mission ]
}
@endsalt

@startsalt uc01-m2-confirm
scale 1.5
{+
  <b>Accept this mission?
  ==
  The countdown of 60 minutes starts immediately
  and cannot be paused.
  The objectives are revealed after you accept.
  ..
  { [ Cancel ] | [ Accept and start ] }
}
@endsalt

@startsalt uc01-m3-active
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications }
  ==
  <b>The Forgotten Courtyard
  <b>Time left: 52:14
  Progress: 0 of 2 objectives approved
  --
  <b>1. The date on the fountain  (10 points)
  Which year is carved on the fountain?
  { "Your answer        " | [ Submit answer ] }
  Wrong answer. 4 attempts left.
  --
  <b>2. The old doorway  (20 points)
  Take a photo of the doorway of the palace.
  [ Add photo ]
  --
  [ Withdraw from the mission ]
}
@endsalt

@startsalt uc01-m4-photo-proof
scale 1.5
{+
  <b>2. The old doorway
  <b>Time left: 31:40
  ==
  Take a photo of the doorway of the palace.
  ..
  { [ Choose file ] | doorway.jpg (2.1 MB) }
  JPEG, PNG or WebP, at most 5 MB
  ..
  {+ . | . | .
     . | Photo preview | .
     . | . | . }
  ..
  { [ Cancel ] | [ Send proof ] }
}
@endsalt

@startsalt uc01-m5-waiting
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications }
  ==
  <b>The Forgotten Courtyard
  Status: waiting for review
  --
  {# 1. The date on the fountain | Approved
    2. The old doorway | Waiting for the author }
  --
  You have submitted every objective in time.
  You will be notified when the author reviews your proof.
}
@endsalt

@startsalt uc01-m6-review
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications }
  ==
  <b>Proof to review
  Mission: The Forgotten Courtyard
  Objective: 2. The old doorway
  Participant: marta_92
  ..
  {+ . | . | .
     . | Photo sent by the participant | .
     . | . | . }
  ..
  Reason (required to reject)
  "                                        "
  { [ Reject ] | [ Approve ] }
}
@endsalt

@startsalt uc01-m7-completed
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications (1) }
  ==
  <b>Mission completed!
  The Forgotten Courtyard
  --
  {# 1. The date on the fountain | Approved | 10
    2. The old doorway | Approved | 20
    Secret timed bonus | . | x 1.5
    <b>Points earned | . | <b>45 }
  --
  { [ Back to my area ] | [ Explore missions ] }
}
@endsalt

@startsalt uc01-m8-expired
scale 1.5
{+
  {/ <b>SideQuest | Explore | My area | Notifications (1) }
  ==
  <b>Time expired
  The Forgotten Courtyard
  --
  {# 1. The date on the fountain | Approved
    2. The old doorway | Not submitted }
  --
  The time ran out before you submitted every objective.
  No points were awarded. Attempts left: 1
  { [ Back to my area ] | [ Try again ] }
}
@endsalt
```

</details>
