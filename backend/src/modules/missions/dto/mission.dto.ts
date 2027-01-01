import { paginationQuery } from '../../../shared/http/pagination';
import { Validator, v, type Infer } from '../../../shared/validation';
import type { AccessSource } from '../../../shared/ports';
import type { UserSummary } from '../../users';
import {
  MISSION_MODES,
  MISSION_VISIBILITIES,
  PARTICIPATION_TYPES,
  VERIFICATION_TYPES,
  type Category,
  type Mission,
  type MissionAccess,
  type MissionMode,
  type MissionStatus,
  type MissionVisibility,
  type Objective,
  type ParticipationType,
  type VerificationType,
} from '../models';

// Request rules of the `missions` module (A-26: the same limits as the data model and the database). v.object
// keeps only the listed fields: authorId, status, publishedAt or version of the row are never taken from a body.

/** Objectives per mission: not fixed by the brief; 20 keeps the forms and the preview readable. */
export const MAX_OBJECTIVES = 20;

const objectiveInput = v.object({
  /** Only on PATCH: the id of an existing ANSWER objective whose answer the author does not retype. */
  id: v.uuid().optional(),
  title: v.string({ min: 1, max: 120 }),
  description: v.string({ min: 1, max: 2000 }),
  verificationType: v.enum(VERIFICATION_TYPES),
  /** Plain text, only for ANSWER: hashed with bcrypt and never stored or returned as text (O2). */
  answer: v.string({ min: 1, max: 200 }).optional(),
  points: v.int({ min: 0, max: 100 }).optional(),
});
export type ObjectiveInput = Infer<typeof objectiveInput>;

const location = v.object({
  lat: v.latitude(),
  lng: v.longitude(),
  placeName: v.string({ max: 120 }).optional(),
});

const fields = {
  title: v.string({ min: 3, max: 100 }),
  teaser: v.string({ min: 1, max: 280 }),
  description: v.string({ min: 1, max: 5000 }),
  categoryId: v.uuid(),
  mode: v.enum(MISSION_MODES),
  timeLimitSec: v.int({ min: 60, max: 604800 }).optional(),
  location: location.optional(),
  conditions: v.string({ max: 1000 }).optional(),
  visibility: v.enum(MISSION_VISIBILITIES).optional(),
  participationType: v.enum(PARTICIPATION_TYPES).optional(),
  minTeamSize: v.int({ min: 1, max: 6 }).optional(),
  maxTeamSize: v.int({ min: 1, max: 6 }).optional(),
  minContributors: v.int({ min: 1, max: 6 }).optional(),
  maxParticipants: v.int({ min: 1, max: 100000 }).optional(),
  maxAttempts: v.int({ min: 1, max: 3 }).optional(),
  objectives: v.array(objectiveInput, { max: MAX_OBJECTIVES }).optional(),
};

/** POST /missions: a new DRAFT. Objectives may come later, but publishing needs at least one (A-05). */
export const createMissionBody = v.object(fields);
export type CreateMissionBody = Infer<typeof createMissionBody>;

/** The fields a PATCH may set to null, to remove them. */
export const CLEARABLE = [
  'timeLimitSec',
  'location',
  'conditions',
  'minTeamSize',
  'maxTeamSize',
  'minContributors',
  'maxParticipants',
] as const;
type Clearable = (typeof CLEARABLE)[number];

const patchShape = v.object({
  ...Object.fromEntries(Object.entries(fields).map(([k, rule]) => [k, rule.optional()])),
  /** The version the client read (optimistic lock, A-06): required, so a stale form never overwrites. */
  version: v.int({ min: 0 }),
} as typeof fields & { version: Validator<number> });

/**
 * PATCH /missions/{id}: only the fields sent change. The shared Validator treats null as "missing", so the
 * fields that can be removed are read here: `"maxParticipants": null` means "unlimited again".
 */
export const updateMissionBody = new Validator<UpdateMissionBody>((value, path) => {
  const r = patchShape.validate(value, path);
  if (!r.ok) return r;
  const input = value as Record<string, unknown>;
  const cleared = CLEARABLE.filter((key) => input[key] === null);
  return { ok: true, value: { ...(r.value as Omit<UpdateMissionBody, 'cleared'>), cleared } };
});
export type UpdateMissionBody = Partial<Omit<CreateMissionBody, never>> & {
  version: number;
  cleared: Clearable[];
};

/**
 * GET /missions. R02 implements only `mine=true` (contract-change #115): the caller's missions, every state. The
 * public search filters (q, category, availability, mode, participationType, bbox) come with R03.
 */
export const searchMissionsQuery = v.object({ mine: v.boolean().optional(), ...paginationQuery });
export type SearchMissionsQuery = Infer<typeof searchMissionsQuery>;

export const missionIdParams = v.object({ id: v.uuid() });
export type MissionIdParams = Infer<typeof missionIdParams>;

// --- Allow-list (R07) ---------------------------------------------------------------------------------------

export const accessUserParams = v.object({ id: v.uuid(), userId: v.uuid() });
export type AccessUserParams = Infer<typeof accessUserParams>;

export const grantAccessBody = v.object({ nickname: v.string({ min: 1, max: 30 }) });
export type GrantAccessBody = Infer<typeof grantAccessBody>;

/** One row of GET /missions/{id}/access: who, and why (MANUAL by the author, INVITE by an accepted invitation). */
export interface AccessEntryDto {
  user: UserSummary;
  source: AccessSource;
  grantedAt: string;
}

export function toAccessEntryDto(row: MissionAccess, user: UserSummary): AccessEntryDto {
  return { user, source: row.source, grantedAt: row.grantedAt.toISOString() };
}

// --- Response DTOs ------------------------------------------------------------------------------------------
// Each mapper copies only the allowed fields. `answerHash` is never copied by any of them (O2), and the
// secret preview has no objective titles or descriptions (A-07).

export interface CategoryDto {
  id: string;
  name: string;
}

export interface ObjectiveDto {
  id: string;
  position: number;
  title: string;
  description: string;
  verificationType: VerificationType;
  points: number;
}

export interface LocationDto {
  lat: number;
  lng: number;
  placeName: string | null;
  /** True when lat/lng are rounded (SECRET_TIMED before acceptance, A-07). */
  approximate: boolean;
}

/** The fields everybody who can see the mission gets, preview included (A-07). */
export interface MissionSummaryDto {
  id: string;
  title: string;
  teaser: string;
  category: CategoryDto;
  mode: MissionMode;
  status: MissionStatus;
  visibility: MissionVisibility;
  participationType: ParticipationType;
  timeLimitSec: number | null;
  objectiveCount: number;
  totalPoints: number;
  location: LocationDto | null;
  author: UserSummary | null;
  publishedAt: string | null;
}

/**
 * GET /missions/{id}. `preview: true` for a SECRET_TIMED mission seen before acceptance: no `objectives` and no
 * description. Otherwise the objectives (never their answer) and every setting.
 */
export interface MissionDetailDto extends MissionSummaryDto {
  preview: boolean;
  conditions: string | null;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
  maxParticipants: number | null;
  maxAttempts: number;
  description?: string;
  objectives?: ObjectiveDto[];
  /** Only for the author and admins: needed to send the next PATCH (A-06). */
  version?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Two decimals of a degree is about 1 km: enough to show the area of a secret mission on the map without giving
 * away the exact spot before acceptance (A-07).
 */
export const APPROXIMATE_DECIMALS = 2;
const round = (n: number) => Number(n.toFixed(APPROXIMATE_DECIMALS));

export const toCategoryDto = (c: Category): CategoryDto => ({ id: c.id, name: c.name });

export const toObjectiveDto = (o: Objective): ObjectiveDto => ({
  id: o.id,
  position: o.position,
  title: o.title,
  description: o.description,
  verificationType: o.verificationType,
  points: o.points,
});

function toLocationDto(m: Mission, approximate: boolean): LocationDto | null {
  if (m.lat === null || m.lng === null) return null;
  return {
    lat: approximate ? round(m.lat) : m.lat,
    lng: approximate ? round(m.lng) : m.lng,
    placeName: m.placeName,
    approximate,
  };
}

/** Needs `mission.category` and `mission.objectives` loaded. */
export function toMissionSummaryDto(
  m: Mission,
  author: UserSummary | null,
  exactLocation: boolean,
): MissionSummaryDto {
  const objectives = m.objectives ?? [];
  return {
    id: m.id,
    title: m.title,
    teaser: m.teaser,
    category: toCategoryDto(m.category as Category),
    mode: m.mode,
    status: m.status,
    visibility: m.visibility,
    participationType: m.participationType,
    timeLimitSec: m.timeLimitSec,
    objectiveCount: objectives.length,
    totalPoints: objectives.reduce((sum, o) => sum + o.points, 0),
    location: toLocationDto(m, !exactLocation),
    author,
    publishedAt: m.publishedAt ? m.publishedAt.toISOString() : null,
  };
}

/**
 * `full`: the viewer may see the objectives (ORDINARY, or author / admin / engaged). `owner`: author or admin,
 * who also get `version`. A SECRET_TIMED preview is `full: false`: no description, objectives or exact location.
 */
export function toMissionDetailDto(
  m: Mission,
  author: UserSummary | null,
  { full, owner }: { full: boolean; owner: boolean },
): MissionDetailDto {
  const secretPreview = !full;
  const dto: MissionDetailDto = {
    ...toMissionSummaryDto(m, author, !secretPreview || m.mode === 'ORDINARY'),
    preview: secretPreview,
    conditions: m.conditions,
    minTeamSize: m.minTeamSize,
    maxTeamSize: m.maxTeamSize,
    minContributors: m.minContributors,
    maxParticipants: m.maxParticipants,
    maxAttempts: m.maxAttempts,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
  if (full) {
    dto.description = m.description;
    dto.objectives = [...(m.objectives ?? [])].sort((a, b) => a.position - b.position).map(toObjectiveDto);
  }
  if (owner) dto.version = m.version;
  return dto;
}

// --- Internal shape for other modules (decision 1 of S0-API) ------------------------------------------------

/**
 * Returned by getMissionForParticipation: server side only, never sent to a client. It carries `answerHash`,
 * so `participations` can check an ANSWER objective with bcrypt.compare(normalizeAnswer(attempt), answerHash).
 */
export interface MissionInternal {
  id: string;
  authorId: string;
  title: string;
  mode: MissionMode;
  status: MissionStatus;
  visibility: MissionVisibility;
  participationType: ParticipationType;
  timeLimitSec: number | null;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
  maxParticipants: number | null;
  maxAttempts: number;
  version: number;
  objectives: {
    id: string;
    position: number;
    title: string;
    verificationType: VerificationType;
    answerHash: string | null;
    points: number;
  }[];
}

export function toMissionInternal(m: Mission): MissionInternal {
  return {
    id: m.id,
    authorId: m.authorId,
    title: m.title,
    mode: m.mode,
    status: m.status,
    visibility: m.visibility,
    participationType: m.participationType,
    timeLimitSec: m.timeLimitSec,
    minTeamSize: m.minTeamSize,
    maxTeamSize: m.maxTeamSize,
    minContributors: m.minContributors,
    maxParticipants: m.maxParticipants,
    maxAttempts: m.maxAttempts,
    version: m.version,
    objectives: [...(m.objectives ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((o) => ({
        id: o.id,
        position: o.position,
        title: o.title,
        verificationType: o.verificationType,
        answerHash: o.answerHash,
        points: o.points,
      })),
  };
}
