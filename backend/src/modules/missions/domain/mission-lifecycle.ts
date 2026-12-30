import type { MissionStatus } from '../models/mission.model';

/** What can happen to a mission (A-05). DELETE is not a state: only a DRAFT disappears. */
export type MissionAction = 'PUBLISH' | 'CLOSE' | 'ARCHIVE';

/**
 * State machine of a mission (A-05, docs/design/data-model.md "State transitions"):
 *
 *   DRAFT --PUBLISH--> PUBLISHED --CLOSE--> CLOSED --ARCHIVE--> ARCHIVED
 *
 * Every other transition is refused (409 INVALID_STATE in the service). An ARCHIVED mission is never reopened:
 * the author duplicates it as a new DRAFT (A-13). Pure class: no database, no clock, unit-tested alone.
 */
export class MissionLifecycle {
  private static readonly TRANSITIONS: Record<MissionAction, { from: MissionStatus; to: MissionStatus }> = {
    PUBLISH: { from: 'DRAFT', to: 'PUBLISHED' },
    CLOSE: { from: 'PUBLISHED', to: 'CLOSED' },
    ARCHIVE: { from: 'CLOSED', to: 'ARCHIVED' },
  };

  /** The next state, or null when the action is not allowed from `status`. */
  next(status: MissionStatus, action: MissionAction): MissionStatus | null {
    const t = MissionLifecycle.TRANSITIONS[action];
    return t.from === status ? t.to : null;
  }

  /** Only a DRAFT can be deleted (A-05): once published, participants may hold history on it. */
  canDelete(status: MissionStatus): boolean {
    return status === 'DRAFT';
  }

  /** CLOSED and ARCHIVED missions are frozen: no more edits, only archive or duplicate. */
  canEdit(status: MissionStatus): boolean {
    return status === 'DRAFT' || status === 'PUBLISHED';
  }
}
