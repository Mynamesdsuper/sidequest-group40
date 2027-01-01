import { Router, type RequestHandler } from 'express';
import { validate } from '../../shared/validation';
import {
  accessUserParams,
  createMissionBody,
  grantAccessBody,
  missionIdParams,
  searchMissionsQuery,
  updateMissionBody,
} from './dto/mission.dto';
import type { MissionsController } from './missions.controller';

/** The auth middleware, given by index.ts (they come from the `auth` module). */
export interface MissionsGuards {
  requireAuth: RequestHandler;
  optionalAuth: RequestHandler;
}

// Routes of the `missions` module, with their full path under /api/v1 (missions.openapi.yaml).
// Order of each route: authentication -> request validation -> controller. Who may act (author, admin) and who
// may see (A-16) are checked in the service, so the rule holds for every caller.
export function createMissionsRouter(controller: MissionsController, guards: MissionsGuards): Router {
  const { requireAuth, optionalAuth } = guards;
  const byId = validate({ params: missionIdParams });
  const router = Router();

  router.get('/categories', controller.listCategories);

  router.get('/missions', optionalAuth, validate({ query: searchMissionsQuery }), controller.search);
  router.post('/missions', requireAuth, validate({ body: createMissionBody }), controller.create);
  router.get('/missions/:id', optionalAuth, byId, controller.getDetail);
  router.patch(
    '/missions/:id',
    requireAuth,
    validate({ params: missionIdParams, body: updateMissionBody }),
    controller.update,
  );
  router.delete('/missions/:id', requireAuth, byId, controller.remove);

  router.post('/missions/:id/publish', requireAuth, byId, controller.publish);
  router.post('/missions/:id/close', requireAuth, byId, controller.close);
  router.post('/missions/:id/archive', requireAuth, byId, controller.archive);
  router.post('/missions/:id/duplicate', requireAuth, byId, controller.duplicate);

  // Allow-list of a RESTRICTED mission (R07): the author only, checked in MissionAccessService.
  router.get('/missions/:id/access', requireAuth, byId, controller.listAccess);
  router.post(
    '/missions/:id/access',
    requireAuth,
    validate({ params: missionIdParams, body: grantAccessBody }),
    controller.grantAccess,
  );
  router.delete(
    '/missions/:id/access/:userId',
    requireAuth,
    validate({ params: accessUserParams }),
    controller.revokeAccess,
  );
  return router;
}
