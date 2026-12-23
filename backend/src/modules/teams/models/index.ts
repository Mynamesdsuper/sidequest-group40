import type { Sequelize } from 'sequelize';
import { Team, TeamInvitation, TeamMembership } from './team.model';

// Sequelize models of the `teams` module, registered by shared/db/models.ts.
export function initModels(sequelize: Sequelize): void {
  Team.initModel(sequelize);
  TeamMembership.initModel(sequelize);
  TeamInvitation.initModel(sequelize);
}

// Associations only between the module's own models; users are read through the `users` public API.
export function associate(): void {
  Team.hasMany(TeamMembership, { foreignKey: 'teamId', as: 'memberships' });
  TeamMembership.belongsTo(Team, { foreignKey: 'teamId', as: 'team' });
  TeamInvitation.belongsTo(Team, { foreignKey: 'teamId', as: 'team' });
}

export { Team, TeamMembership, TeamInvitation, TEAM_ROLES, TEAM_INVITATION_STATUSES } from './team.model';
export type { TeamRole, TeamInvitationStatus } from './team.model';
