import type { MissionMode, ParticipationType, VerificationType } from '../models/mission.model';

/** The settings of a mission that must agree with each other (merged state after a create or an edit). */
export interface MissionSettings {
  mode: MissionMode;
  timeLimitSec: number | null;
  lat: number | null;
  lng: number | null;
  participationType: ParticipationType;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
}

/** An objective as sent by the author: `answer` is plain text, hashed by the service (O2). */
export interface ObjectiveDraft {
  verificationType: VerificationType;
  /** The plain answer, required for a new ANSWER objective. */
  answer?: string;
  /** True when the objective keeps the answer hash it already had (edit without retyping the answer). */
  keepsAnswer?: boolean;
}

/** Field path -> message, the same shape as the Validator errors (details.fields). */
export type FieldErrors = Record<string, string>;

/** A-19 caps a team at 6 members. */
export const MAX_TEAM_SIZE = 6;

/**
 * Cross-field rules of a mission (data model M1-M3, O2). The Validator checks each field alone (types, ranges,
 * lengths); this class checks the fields together, on the state the mission would have after the change. The
 * database has the same rules as CHECK constraints: this class gives the user a clear 400 instead of a 500.
 */
export class MissionRules {
  check(settings: MissionSettings, objectives: ObjectiveDraft[]): FieldErrors {
    const errors: FieldErrors = {};

    // M1: a secret-timed mission always has a timer; an ordinary one may have it (A-11).
    if (settings.mode === 'SECRET_TIMED' && settings.timeLimitSec === null)
      errors['body.timeLimitSec'] = 'is required for a SECRET_TIMED mission';

    // M2: a point needs both coordinates.
    if ((settings.lat === null) !== (settings.lng === null))
      errors['body.location'] = 'needs both lat and lng';

    // M3: team sizes only for TEAM missions, and consistent with each other.
    const { minTeamSize: min, maxTeamSize: max, minContributors: contributors } = settings;
    if (settings.participationType === 'INDIVIDUAL') {
      if (min !== null || max !== null || contributors !== null)
        errors['body.participationType'] = 'team sizes are allowed only for TEAM missions';
    } else if (min === null || max === null || contributors === null) {
      errors['body.participationType'] = 'a TEAM mission needs minTeamSize, maxTeamSize and minContributors';
    } else {
      if (min > max) errors['body.minTeamSize'] = 'must not be greater than maxTeamSize';
      if (max > MAX_TEAM_SIZE) errors['body.maxTeamSize'] = `must be at most ${MAX_TEAM_SIZE}`;
      if (contributors > min) errors['body.minContributors'] = 'must not be greater than minTeamSize';
    }

    // O2: an ANSWER objective has an answer; the other types never have one.
    objectives.forEach((o, i) => {
      const hasAnswer = o.answer !== undefined || o.keepsAnswer === true;
      if (o.verificationType === 'ANSWER' && !hasAnswer)
        errors[`body.objectives[${i}].answer`] = 'is required for an ANSWER objective';
      if (o.verificationType !== 'ANSWER' && o.answer !== undefined)
        errors[`body.objectives[${i}].answer`] = 'is allowed only for an ANSWER objective';
    });

    return errors;
  }
}

/**
 * Normalization of an answer (A-10): trimmed, inner whitespace collapsed to one space, lowercased. The author's
 * answer is hashed in this form, and `participations` (R05) must normalize each attempt the same way before
 * bcrypt.compare: that is why the function is part of the public API of the module.
 */
export function normalizeAnswer(answer: string): string {
  return answer.trim().replace(/\s+/g, ' ').toLowerCase();
}
