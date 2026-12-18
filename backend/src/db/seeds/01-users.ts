import type { QueryOptions } from 'sequelize';
import type { MigrationContext } from '../../shared/db';

// Seed of the `users` module (R01, P1): the demo accounts of docs/design/scaffold-spec.md §7.6, also listed in
// the README and in e2e/fixtures/users.ts. Runs on every db:seed / test reset, so it is idempotent:
// ON CONFLICT DO NOTHING (ignoreDuplicates) skips the accounts that already exist.

/** Fixed IDs, so the seeds of the other modules (missions, teams, …) can refer to the demo users. */
export const DEMO_USER_IDS = {
  admin: '00000000-0000-4000-8000-000000000001',
  alice: '00000000-0000-4000-8000-000000000002',
  bob: '00000000-0000-4000-8000-000000000003',
  carol: '00000000-0000-4000-8000-000000000004',
  dave: '00000000-0000-4000-8000-000000000005',
  erin: '00000000-0000-4000-8000-000000000006',
} as const;

// bcrypt hashes (cost 10) of the two public demo passwords, computed once: hashing on every test reset
// would make the test suite slow. The passwords are public on purpose (README); real users never are.
const ADMIN_PASSWORD_HASH = '$2b$10$Hvc58PRRe5WSWJEYyD6SeOkSvIkWNmPQMtkT40e9PP704lJRsr3XG'; // Admin123!
const USER_PASSWORD_HASH = '$2b$10$A/aXRTfs0pTnMRGZn0tEjOsTw1huQPTbaR59AhBWI19SqVpSWc5Xe'; // Password123!

// Sequelize's bulkInsert supports `ignoreDuplicates` (it adds ON CONFLICT DO NOTHING on PostgreSQL), but its
// type definitions only declare QueryOptions, so the option is typed here.
const IGNORE_DUPLICATES: QueryOptions & { ignoreDuplicates: boolean } = { ignoreDuplicates: true };

// A fixed date keeps the seed deterministic (same data on every machine and in CI).
const SEEDED_AT = new Date('2026-11-23T09:00:00Z');

const demoUser = (nickname: Exclude<keyof typeof DEMO_USER_IDS, 'admin'>, city: string) => ({
  id: DEMO_USER_IDS[nickname],
  email: `${nickname}@sidequest.test`,
  passwordHash: USER_PASSWORD_HASH,
  nickname,
  fullName: null,
  bio: null,
  city,
  avatarUrl: null,
  role: 'USER',
  status: 'ACTIVE',
  tokenVersion: 0,
  createdAt: SEEDED_AT,
  updatedAt: SEEDED_AT,
});

export async function up({ context: qi }: MigrationContext): Promise<void> {
  await qi.bulkInsert(
    'Users',
    [
      {
        id: DEMO_USER_IDS.admin,
        email: 'admin@sidequest.test',
        passwordHash: ADMIN_PASSWORD_HASH,
        nickname: 'admin',
        fullName: 'SideQuest Admin',
        bio: 'Platform moderator (demo account).',
        city: 'Napoli',
        avatarUrl: null,
        role: 'ADMIN',
        status: 'ACTIVE',
        tokenVersion: 0,
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      },
      demoUser('alice', 'Napoli'),
      demoUser('bob', 'Napoli'),
      demoUser('carol', 'Salerno'),
      demoUser('dave', 'Caserta'),
      demoUser('erin', 'Napoli'),
    ],
    IGNORE_DUPLICATES,
  );
}
