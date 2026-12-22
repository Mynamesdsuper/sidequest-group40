import type { QueryOptions } from 'sequelize';
import type { MigrationContext } from '../../shared/db';
import { DEMO_USER_IDS } from './01-users';

// Seed of the `teams` module (R10, P3): two demo teams and one pending invitation, so teams can be shown
// without creating anything first. Runs on every db:seed / test reset, so it is idempotent
// (ON CONFLICT DO NOTHING on the fixed ids).

export const DEMO_TEAM_IDS = {
  nightOwls: '00000000-0000-4000-8000-000000000401',
  mapMakers: '00000000-0000-4000-8000-000000000402',
} as const;

const IGNORE_DUPLICATES: QueryOptions & { ignoreDuplicates: boolean } = { ignoreDuplicates: true };
const SEEDED_AT = new Date('2026-11-24T09:00:00Z');
const later = (minutes: number) => new Date(SEEDED_AT.getTime() + minutes * 60_000);
const stamps = (at: Date) => ({ createdAt: at, updatedAt: at });

export async function up({ context: qi }: MigrationContext): Promise<void> {
  await qi.bulkInsert(
    'Teams',
    [
      {
        id: DEMO_TEAM_IDS.nightOwls,
        name: 'Night Owls',
        createdById: DEMO_USER_IDS.alice,
        disbandedAt: null,
        ...stamps(SEEDED_AT),
      },
      {
        id: DEMO_TEAM_IDS.mapMakers,
        name: 'Map Makers',
        createdById: DEMO_USER_IDS.carol,
        disbandedAt: null,
        ...stamps(SEEDED_AT),
      },
    ],
    IGNORE_DUPLICATES,
  );

  const membership = (id: string, teamId: string, userId: string, role: string, at: Date) => ({
    id,
    teamId,
    userId,
    role,
    joinedAt: at,
    leftAt: null,
    ...stamps(at),
  });
  await qi.bulkInsert(
    'TeamMemberships',
    [
      membership(
        '00000000-0000-4000-8000-000000000411',
        DEMO_TEAM_IDS.nightOwls,
        DEMO_USER_IDS.alice,
        'TEAM_ADMIN',
        SEEDED_AT,
      ),
      membership(
        '00000000-0000-4000-8000-000000000412',
        DEMO_TEAM_IDS.nightOwls,
        DEMO_USER_IDS.bob,
        'MEMBER',
        later(10),
      ),
      membership(
        '00000000-0000-4000-8000-000000000413',
        DEMO_TEAM_IDS.mapMakers,
        DEMO_USER_IDS.carol,
        'TEAM_ADMIN',
        SEEDED_AT,
      ),
      membership(
        '00000000-0000-4000-8000-000000000414',
        DEMO_TEAM_IDS.mapMakers,
        DEMO_USER_IDS.dave,
        'MEMBER',
        later(20),
      ),
    ],
    IGNORE_DUPLICATES,
  );

  await qi.bulkInsert(
    'TeamInvitations',
    [
      {
        id: '00000000-0000-4000-8000-000000000421',
        teamId: DEMO_TEAM_IDS.nightOwls,
        inviterId: DEMO_USER_IDS.alice,
        inviteeId: DEMO_USER_IDS.erin,
        status: 'PENDING',
        respondedAt: null,
        ...stamps(later(30)),
      },
    ],
    IGNORE_DUPLICATES,
  );
}
