import type { QueryOptions } from 'sequelize';
import type { MigrationContext } from '../../shared/db';

// Seed of the `missions` module (R02, P1): the fixed list of categories of A-23. Runs on every db:seed / test
// reset, so it is idempotent: ON CONFLICT DO NOTHING (ignoreDuplicates) skips the rows that already exist.

/** Fixed IDs, so the mission seed (03-missions) and the tests can refer to a category. */
export const CATEGORY_IDS = {
  exploration: '00000000-0000-4000-8000-0000000000c1',
  puzzle: '00000000-0000-4000-8000-0000000000c2',
  culture: '00000000-0000-4000-8000-0000000000c3',
  photography: '00000000-0000-4000-8000-0000000000c4',
  creative: '00000000-0000-4000-8000-0000000000c5',
  outdoor: '00000000-0000-4000-8000-0000000000c6',
} as const;

const NAMES: Record<keyof typeof CATEGORY_IDS, string> = {
  exploration: 'Exploration',
  puzzle: 'Puzzle',
  culture: 'Culture',
  photography: 'Photography',
  creative: 'Creative challenge',
  outdoor: 'Outdoor',
};

// See 01-users: bulkInsert supports ignoreDuplicates, but its types only declare QueryOptions.
const IGNORE_DUPLICATES: QueryOptions & { ignoreDuplicates: boolean } = { ignoreDuplicates: true };
const SEEDED_AT = new Date('2026-11-23T09:00:00Z');

export async function up({ context: qi }: MigrationContext): Promise<void> {
  const rows = (Object.keys(CATEGORY_IDS) as (keyof typeof CATEGORY_IDS)[]).map((key) => ({
    id: CATEGORY_IDS[key],
    name: NAMES[key],
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  }));
  await qi.bulkInsert('Categories', rows, IGNORE_DUPLICATES);
}
