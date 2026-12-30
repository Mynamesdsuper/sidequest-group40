import type { MissionMode, MissionVisibility, ParticipationType } from '../models/mission.model';

/** The editable fields of a mission, as they are now or as the author wants them. */
export interface EditableMission {
  title: string;
  teaser: string;
  description: string;
  conditions: string | null;
  categoryId: string;
  mode: MissionMode;
  timeLimitSec: number | null;
  lat: number | null;
  lng: number | null;
  placeName: string | null;
  visibility: MissionVisibility;
  participationType: ParticipationType;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
  maxParticipants: number | null;
  maxAttempts: number;
}

export type EditDecision = { ok: true } | { ok: false; fields: Record<string, string> };

/** Always editable (A-06), also after the first acceptance. */
const FREE_FIELDS = new Set<keyof EditableMission>(['title', 'teaser', 'description', 'conditions']);

/**
 * Editing rules of A-06. A DRAFT, or a PUBLISHED mission nobody has accepted yet, is fully editable. After the
 * first acceptance (`started`):
 * - title, teaser, description and conditions stay editable;
 * - capacity (`maxParticipants`) can only go up, and "unlimited" (null) is the top;
 * - visibility can only widen, RESTRICTED -> PUBLIC (narrowing would hide the mission from people playing it);
 * - everything else, objectives included, is locked: changing it would invalidate the running attempts.
 * Pure class: it compares two plain objects, so it is unit-tested without a database.
 */
export class EditPolicy {
  check(
    current: EditableMission,
    wanted: EditableMission,
    started: boolean,
    objectivesChanged: boolean,
  ): EditDecision {
    if (!started) return { ok: true };
    const fields: Record<string, string> = {};

    for (const key of Object.keys(current) as (keyof EditableMission)[]) {
      if (FREE_FIELDS.has(key) || key === 'maxParticipants' || key === 'visibility') continue;
      if (current[key] !== wanted[key]) fields[`body.${key}`] = 'is locked after the first acceptance';
    }
    if (objectivesChanged) fields['body.objectives'] = 'are locked after the first acceptance';

    if (!EditPolicy.capacityGrows(current.maxParticipants, wanted.maxParticipants))
      fields['body.maxParticipants'] = 'can only go up after the first acceptance';

    if (current.visibility === 'PUBLIC' && wanted.visibility === 'RESTRICTED')
      fields['body.visibility'] = 'can only widen (RESTRICTED -> PUBLIC) after the first acceptance';

    return Object.keys(fields).length ? { ok: false, fields } : { ok: true };
  }

  /** null means unlimited: the largest possible capacity. */
  private static capacityGrows(current: number | null, wanted: number | null): boolean {
    if (wanted === null) return true;
    if (current === null) return false;
    return wanted >= current;
  }
}
