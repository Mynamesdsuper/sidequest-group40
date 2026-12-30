import type { Viewer } from '../../../shared/ports';
import type { MissionMode, MissionStatus, MissionVisibility } from '../models/mission.model';

export interface VisibleMission {
  authorId: string;
  status: MissionStatus;
  visibility: MissionVisibility;
  mode: MissionMode;
}

/** Facts about the viewer that come from the database or from other modules (ports). */
export interface ViewerFacts {
  /** A row in MissionAccesses for this mission (A-16). */
  hasGrant: boolean;
  /** Has, or had, a participation in the mission (ParticipationQueryPort.isUserEngaged, R04). */
  engaged: boolean;
}

/**
 * Who sees a mission, and who sees its objectives (A-05, A-07, A-16). Pure class, unit-tested alone.
 *
 * Seeing the mission:
 * - the author and admins always;
 * - DRAFT: nobody else;
 * - ARCHIVED: hidden from explore, still visible to past participants (A-05);
 * - RESTRICTED: only users in the allow-list, or already engaged (A-16);
 * - otherwise (PUBLISHED or CLOSED, PUBLIC): everybody, guests included.
 * Whoever cannot see it gets 404, never 403, so its existence does not leak.
 *
 * Seeing the objectives: ORDINARY missions show them to whoever sees the mission; SECRET_TIMED missions only to
 * the author, admins and engaged users. The others get the preview (A-07).
 */
export class VisibilityPolicy {
  canSee(mission: VisibleMission, viewer: Viewer | null, facts: ViewerFacts): boolean {
    if (this.isOwnerOrAdmin(mission, viewer)) return true;
    if (mission.status === 'DRAFT') return false;
    if (mission.status === 'ARCHIVED') return facts.engaged;
    if (mission.visibility === 'RESTRICTED') return facts.hasGrant || facts.engaged;
    return true;
  }

  seesObjectives(mission: VisibleMission, viewer: Viewer | null, facts: ViewerFacts): boolean {
    if (!this.canSee(mission, viewer, facts)) return false;
    if (mission.mode === 'ORDINARY') return true;
    return this.isOwnerOrAdmin(mission, viewer) || facts.engaged;
  }

  isOwnerOrAdmin(mission: Pick<VisibleMission, 'authorId'>, viewer: Viewer | null): boolean {
    return viewer !== null && (viewer.id === mission.authorId || viewer.role === 'ADMIN');
  }
}
