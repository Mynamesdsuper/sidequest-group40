import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import type { TeamMembershipPort } from '../../shared/ports';
import * as auth from '../auth';
import * as users from '../users';
import * as models from './models';
import { TeamInvitationService } from './services/team-invitation.service';
import { TeamRepository } from './services/team.repository';
import { TeamService } from './services/team.service';
import { TeamsController } from './teams.controller';
import { createTeamsRouter } from './teams.routes';

// Public API of the `teams` module (owner P3, R10, R11, R12). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).

const repository = new TeamRepository();

/** TeamMembershipPort (Strategy), bound in register(): only active members of active teams count. */
const membership: TeamMembershipPort = {
  isMember: (teamId, userId) => repository.isActiveMember(teamId, userId),
  isAdmin: (teamId, userId) => repository.isActiveMember(teamId, userId, 'TEAM_ADMIN'),
  membersOf: async (teamId) => (await repository.activeMembers(teamId)).map((m) => m.userId),
  teamsOf: (userId) => repository.activeTeamIdsOf(userId),
};

/** Builds the services (Dependency Injection by hand) and binds the port. */
function register(ctx: ModuleContext): void {
  const teams = new TeamService(repository, users, ctx.clock, ctx.bus);
  const invitations = new TeamInvitationService(repository, users, ctx.clock, ctx.bus);
  ctx.ports.bindPort('teamMembership', membership);
  ctx.router.use(createTeamsRouter(new TeamsController(teams, invitations), auth.requireAuth));
}

export const definition: ModuleDefinition = { name: 'teams', register, models };

// --- Public API frozen by S0-API (module-contracts.md, "teams") ---------------------------------------------
export const isMember = membership.isMember;
export const isAdmin = membership.isAdmin;
export const membersOf = membership.membersOf;
