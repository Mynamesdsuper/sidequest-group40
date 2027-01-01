import type { Transaction } from 'sequelize';
import { clock } from '../../shared/clock';
import { eventBus } from '../../shared/events';
import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import { getPort, type Viewer } from '../../shared/ports';
import * as auth from '../auth';
import * as users from '../users';
import { EditPolicy } from './domain/edit-policy';
import { MissionLifecycle } from './domain/mission-lifecycle';
import { MissionRules } from './domain/mission-rules';
import { VisibilityPolicy } from './domain/visibility-policy';
import type { MissionInternal, MissionSummaryDto } from './dto/mission.dto';
import { MissionsController } from './missions.controller';
import { createMissionsRouter } from './missions.routes';
import * as models from './models';
import { MissionAccessService } from './services/mission-access.service';
import { MissionRepository } from './services/mission.repository';
import { MissionService } from './services/mission.service';

// Public API of the `missions` module (owner P1, R02, R03, R07). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).

// The objects of the module, wired by hand (Dependency Injection). The service is built at load time, like the
// one of `users`, so the public functions below work before register() (other modules may call them early).
const repository = new MissionRepository();
const service = new MissionService({
  missions: repository,
  lifecycle: new MissionLifecycle(),
  rules: new MissionRules(),
  editPolicy: new EditPolicy(),
  visibility: new VisibilityPolicy(),
  events: eventBus,
  clock,
  participations: () => getPort('participationQuery'),
  authors: (ids) => users.getSummaries(ids),
});
const access = new MissionAccessService({
  missions: repository,
  events: eventBus,
  clock,
  requireAuthor: (viewer, id) => service.requireAuthor(viewer, id),
  canView: (viewer, id) => service.canView(viewer, id),
  findUser: (nickname) => users.findByNickname(nickname),
  summaries: (ids) => users.getSummaries(ids),
});

function register(ctx: ModuleContext): void {
  ctx.router.use(
    createMissionsRouter(new MissionsController(service, access), {
      requireAuth: auth.requireAuth,
      optionalAuth: auth.optionalAuth,
    }),
  );

  // R07: the allow-list is the MissionAccessPort; `invitations` (R08) grants INVITE access through it.
  ctx.ports.bindPort('missionAccess', access);

  // A-04: a suspended author's PUBLISHED missions are closed (Observer, contract-change #98).
  ctx.bus.subscribe('user.sessions.revoked', async ({ userId, reason }) => {
    if (reason === 'SUSPENDED') await service.closeMissionsOfSuspendedAuthor(userId);
  });
}

export const definition: ModuleDefinition = { name: 'missions', register, models };

// --- Public API frozen by S0-API (module-contracts.md, "missions") ------------------------------------------

/**
 * Decision 1: the mission with its objectives (answerHash included) for `participations`, inside the caller's
 * transaction and, with `lock`, with the row locked (A-18). Server side only: never send it to a client.
 * 404 NotFoundError if the mission does not exist.
 */
export const getMissionForParticipation = (
  missionId: string,
  opts?: { transaction?: Transaction; lock?: boolean },
): Promise<MissionInternal> => service.getForParticipation(missionId, opts);

/** The same rule as GET /missions/{id} (A-16): false for a mission the viewer may not see, or that does not exist. */
export const canView = (viewer: Viewer | null, missionId: string): Promise<boolean> =>
  service.canView(viewer, missionId);

/** Decision 4, read only: every mission of the author, any state. */
export const listByAuthor = (userId: string): Promise<MissionSummary[]> => service.listByAuthor(userId);

/** A-10: how an answer is normalized before bcrypt; `participations` must use it for every attempt (R05). */
export { normalizeAnswer } from './domain/mission-rules';

export type MissionSummary = MissionSummaryDto;
export type { MissionInternal } from './dto/mission.dto';
export type {
  MissionMode,
  MissionStatus,
  MissionVisibility,
  ParticipationType,
  VerificationType,
} from './models';
