import { Router, type RequestHandler } from 'express';
import { validate } from '../../shared/validation';
import {
  idParams,
  invitationStatusQuery,
  inviteBody,
  memberParams,
  teamNameBody,
  transferAdminBody,
} from './dto/team.dto';
import type { TeamsController } from './teams.controller';

// Routes of the `teams` module, with their full path under /api/v1 (module-contracts.md, "teams", R10).
// Every route needs a logged-in user; who may do what (member, team admin, invitee) is checked in the services.
export function createTeamsRouter(controller: TeamsController, requireAuth: RequestHandler): Router {
  const router = Router();
  const id = validate({ params: idParams });

  router.post('/teams', requireAuth, validate({ body: teamNameBody }), controller.create);
  router.get('/me/teams', requireAuth, controller.listMine);
  router.get('/teams/:id', requireAuth, id, controller.get);
  router.patch(
    '/teams/:id',
    requireAuth,
    validate({ params: idParams, body: teamNameBody }),
    controller.rename,
  );
  router.post('/teams/:id/leave', requireAuth, id, controller.leave);
  router.delete(
    '/teams/:id/members/:userId',
    requireAuth,
    validate({ params: memberParams }),
    controller.removeMember,
  );
  router.post(
    '/teams/:id/transfer-admin',
    requireAuth,
    validate({ params: idParams, body: transferAdminBody }),
    controller.transferAdmin,
  );

  router.post(
    '/teams/:id/invitations',
    requireAuth,
    validate({ params: idParams, body: inviteBody }),
    controller.invite,
  );
  router.get(
    '/teams/:id/invitations',
    requireAuth,
    validate({ params: idParams, query: invitationStatusQuery }),
    controller.listTeamInvitations,
  );
  router.get(
    '/me/team-invitations',
    requireAuth,
    validate({ query: invitationStatusQuery }),
    controller.listMyInvitations,
  );
  router.post('/team-invitations/:id/accept', requireAuth, id, controller.accept);
  router.post('/team-invitations/:id/decline', requireAuth, id, controller.decline);
  router.post('/team-invitations/:id/revoke', requireAuth, id, controller.revoke);
  return router;
}
