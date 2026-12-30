import type { MissionStatus } from './missions.api';

// The lifecycle as the pages show it (A-05). The backend MissionLifecycle is the authority: these only decide
// which buttons to show, and a refused action still gets 409 INVALID_STATE from the server.

export type MissionAction = 'edit' | 'publish' | 'close' | 'archive' | 'duplicate' | 'delete';

const LABELS: Record<MissionStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  CLOSED: 'Closed',
  ARCHIVED: 'Archived',
};

export function statusLabel(status: MissionStatus): string {
  return LABELS[status];
}

/**
 * The actions for a mission in `status`. The author may do all of them; an admin who is not the author may only
 * close and archive (the backend checks the same: 403 otherwise).
 */
export function availableActions(status: MissionStatus, isAuthor: boolean): MissionAction[] {
  const byStatus: Record<MissionStatus, MissionAction[]> = {
    DRAFT: ['edit', 'publish', 'duplicate', 'delete'],
    PUBLISHED: ['edit', 'close', 'duplicate'],
    CLOSED: ['archive', 'duplicate'],
    ARCHIVED: ['duplicate'],
  };
  const actions = byStatus[status];
  return isAuthor ? actions : actions.filter((a) => a === 'close' || a === 'archive');
}

export const ACTION_LABELS: Record<MissionAction, string> = {
  edit: 'Edit',
  publish: 'Publish',
  close: 'Close',
  archive: 'Archive',
  duplicate: 'Duplicate',
  delete: 'Delete',
};
