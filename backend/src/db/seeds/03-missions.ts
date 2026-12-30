import type { QueryOptions } from 'sequelize';
import type { MigrationContext } from '../../shared/db';
import { DEMO_USER_IDS } from './01-users';
import { CATEGORY_IDS } from './02-categories';

// Seed of the `missions` module (R02, P1): demo missions in every state and kind, around Naples, so the map,
// the explore page (R03) and the other modules have data. Runs on every db:seed / test reset, so it is
// idempotent: fixed IDs + ON CONFLICT DO NOTHING (ignoreDuplicates).

/** Fixed IDs, used by the seeds of the other modules and by the tests. `fountain` is the mission of 07-notifications. */
export const DEMO_MISSION_IDS = {
  fountain: '00000000-0000-4000-8000-000000000201',
  secretCastle: '00000000-0000-4000-8000-000000000202',
  teamHike: '00000000-0000-4000-8000-000000000203',
  privateMuseum: '00000000-0000-4000-8000-000000000204',
  draftMural: '00000000-0000-4000-8000-000000000205',
  closedPhotoWalk: '00000000-0000-4000-8000-000000000206',
} as const;

// See 01-users: bulkInsert supports ignoreDuplicates, but its types only declare QueryOptions.
const IGNORE_DUPLICATES: QueryOptions & { ignoreDuplicates: boolean } = { ignoreDuplicates: true };
const SEEDED_AT = new Date('2026-11-24T09:00:00Z');

// bcrypt (cost 10) of the normalized demo answers (A-10), computed once like the passwords of 01-users, so the
// test reset stays fast. A player typing "  Castel  dell Ovo " matches, because the attempt is normalized too.
const ANSWER_CASTLE = '$2b$10$L8afK4fXOyRVvOhVEsoEgu8puJugs4/rTnxWOMza8qGwW03TJctEa'; // "castel dell ovo"
const ANSWER_VOLCANO = '$2b$10$QLZnzxcXthimg16TI9W3QOPOCG3RBGrb/AQmseyxZlDdRjTzhIpDy'; // "vesuvio"
const ANSWER_YEAR = '$2b$10$HviITUTMhtTrkcYbwLq9cOOj6Wb4fRWOjk9zUbt4WVOI5t18p9qz.'; // "1860"

const mission = (
  id: string,
  authorId: string,
  fields: Record<string, unknown> & { title: string; categoryId: string },
) => ({
  id,
  authorId,
  teaser: 'A demo mission of SideQuest.',
  description: 'Demo mission created by the seed. Read the objectives and have fun.',
  mode: 'ORDINARY',
  timeLimitSec: null,
  lat: null,
  lng: null,
  placeName: null,
  conditions: null,
  status: 'PUBLISHED',
  visibility: 'PUBLIC',
  participationType: 'INDIVIDUAL',
  minTeamSize: null,
  maxTeamSize: null,
  minContributors: null,
  maxParticipants: null,
  maxAttempts: 1,
  publishedAt: SEEDED_AT,
  version: 0,
  createdAt: SEEDED_AT,
  updatedAt: SEEDED_AT,
  ...fields,
});

let objectiveSeq = 0;
const objective = (
  missionId: string,
  position: number,
  title: string,
  verificationType: 'SELF' | 'ANSWER' | 'TEXT_PROOF' | 'IMAGE_PROOF',
  points: number,
  answerHash: string | null = null,
) => ({
  id: `00000000-0000-4000-8000-0000000004${String(++objectiveSeq).padStart(2, '0')}`,
  missionId,
  position,
  title,
  description: `${title}: follow the hint of the mission.`,
  verificationType,
  answerHash,
  points,
  createdAt: SEEDED_AT,
  updatedAt: SEEDED_AT,
});

export async function up({ context: qi }: MigrationContext): Promise<void> {
  const M = DEMO_MISSION_IDS;
  const U = DEMO_USER_IDS;
  await qi.bulkInsert(
    'Missions',
    [
      mission(M.fountain, U.alice, {
        title: 'The forgotten fountain',
        teaser: 'Find the fountain that the guidebooks forget.',
        categoryId: CATEGORY_IDS.exploration,
        lat: 40.8359,
        lng: 14.2488,
        placeName: 'Piazza del Plebiscito',
        maxParticipants: 20,
        maxAttempts: 2,
      }),
      mission(M.secretCastle, U.alice, {
        title: 'Secrets of the sea castle',
        teaser: 'Thirty minutes, three riddles, one castle.',
        categoryId: CATEGORY_IDS.puzzle,
        mode: 'SECRET_TIMED',
        timeLimitSec: 1800,
        lat: 40.8281,
        lng: 14.2475,
        placeName: 'Lungomare',
      }),
      mission(M.teamHike, U.bob, {
        title: 'Team climb to the crater',
        teaser: 'Climb together and take the photo at the top.',
        categoryId: CATEGORY_IDS.outdoor,
        participationType: 'TEAM',
        minTeamSize: 2,
        maxTeamSize: 4,
        minContributors: 2,
        lat: 40.8213,
        lng: 14.4261,
        placeName: 'Vesuvio',
        conditions: 'Good shoes and water.',
      }),
      mission(M.privateMuseum, U.carol, {
        title: 'Private tour of the museum',
        teaser: 'Only for invited friends.',
        categoryId: CATEGORY_IDS.culture,
        visibility: 'RESTRICTED',
        lat: 40.8536,
        lng: 14.2505,
        placeName: 'Museo Archeologico',
      }),
      mission(M.draftMural, U.alice, {
        title: 'Paint a mural sketch',
        teaser: 'Still a draft.',
        categoryId: CATEGORY_IDS.creative,
        status: 'DRAFT',
        publishedAt: null,
      }),
      mission(M.closedPhotoWalk, U.bob, {
        title: 'Old town photo walk',
        teaser: 'Closed: the running walks can still finish.',
        categoryId: CATEGORY_IDS.photography,
        status: 'CLOSED',
        lat: 40.8499,
        lng: 14.2556,
        placeName: 'Spaccanapoli',
      }),
    ],
    IGNORE_DUPLICATES,
  );

  objectiveSeq = 0;
  await qi.bulkInsert(
    'Objectives',
    [
      objective(M.fountain, 1, 'Reach the square', 'SELF', 10),
      objective(M.fountain, 2, 'Name the castle by the sea', 'ANSWER', 20, ANSWER_CASTLE),
      objective(M.fountain, 3, 'Photograph the fountain', 'IMAGE_PROOF', 30),
      objective(M.secretCastle, 1, 'Which volcano do you see?', 'ANSWER', 20, ANSWER_VOLCANO),
      objective(M.secretCastle, 2, 'The year of the plaque', 'ANSWER', 30, ANSWER_YEAR),
      objective(M.secretCastle, 3, 'Describe the view', 'TEXT_PROOF', 20),
      objective(M.teamHike, 1, 'Start together at the trail', 'SELF', 10),
      objective(M.teamHike, 2, 'Photo at the crater', 'IMAGE_PROOF', 40),
      objective(M.privateMuseum, 1, 'Find the mosaic', 'SELF', 15),
      objective(M.draftMural, 1, 'Sketch the idea', 'TEXT_PROOF', 10),
      objective(M.closedPhotoWalk, 1, 'Three photos of the street', 'IMAGE_PROOF', 25),
    ],
    IGNORE_DUPLICATES,
  );

  // Dave is in the allow-list of Carol's RESTRICTED mission (A-16).
  await qi.bulkInsert(
    'MissionAccesses',
    [
      {
        missionId: M.privateMuseum,
        userId: U.dave,
        source: 'MANUAL',
        grantedAt: SEEDED_AT,
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      },
    ],
    IGNORE_DUPLICATES,
  );
}
