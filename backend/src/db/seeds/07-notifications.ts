import type { QueryOptions } from 'sequelize';
import type { MigrationContext } from '../../shared/db';
import { DEMO_USER_IDS } from './01-users';

// Seed of the `notifications` module (R06A, P2): a few demo notifications, so the bell has something to show.
// Runs on every db:seed / test reset, so it is idempotent: fixed IDs + ON CONFLICT DO NOTHING (ignoreDuplicates).

// Same trick as 01-users: bulkInsert supports ignoreDuplicates, but its types only declare QueryOptions.
const IGNORE_DUPLICATES: QueryOptions & { ignoreDuplicates: boolean } = { ignoreDuplicates: true };

// A fixed date keeps the seed deterministic (same data on every machine and in CI).
const SEEDED_AT = new Date('2026-11-23T10:00:00Z');

// shortcut: the demo missions do not exist yet (03-missions is still empty), so these IDs point nowhere;
// replace them with the IDs of 03-missions when P1 seeds the missions.
const DEMO_MISSION_ID = '00000000-0000-4000-8000-000000000201';
const DEMO_PARTICIPATION_ID = '00000000-0000-4000-8000-000000000301';

export async function up({ context: qi }: MigrationContext): Promise<void> {
  await qi.bulkInsert(
    'Notifications',
    [
      // Alice is the author of the demo mission: Bob has accepted it (unread).
      {
        id: '00000000-0000-4000-8000-000000000101',
        userId: DEMO_USER_IDS.alice,
        type: 'mission.accepted',
        payload: JSON.stringify({
          missionId: DEMO_MISSION_ID,
          participationId: DEMO_PARTICIPATION_ID,
          participant: { type: 'USER', userId: DEMO_USER_IDS.bob },
        }),
        readAt: null,
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      },
      {
        id: '00000000-0000-4000-8000-000000000102',
        userId: DEMO_USER_IDS.bob,
        type: 'proof.reviewed',
        payload: JSON.stringify({
          missionId: DEMO_MISSION_ID,
          participationId: DEMO_PARTICIPATION_ID,
          objectiveId: '00000000-0000-4000-8000-000000000401',
          verdict: 'APPROVED',
        }),
        readAt: null,
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      },
      {
        id: '00000000-0000-4000-8000-000000000103',
        userId: DEMO_USER_IDS.bob,
        type: 'invitation.received',
        payload: JSON.stringify({
          invitationId: '00000000-0000-4000-8000-000000000501',
          missionId: DEMO_MISSION_ID,
        }),
        readAt: SEEDED_AT,
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      },
    ],
    IGNORE_DUPLICATES,
  );
}
