import type { Sequelize } from 'sequelize';
import { Category, Mission, MissionAccess, Objective } from './mission.model';

// Sequelize models of the `missions` module, registered by shared/db/models.ts.
export function initModels(sequelize: Sequelize): void {
  Category.initModel(sequelize);
  Mission.initModel(sequelize);
  Objective.initModel(sequelize);
  MissionAccess.initModel(sequelize);
}

// Associations inside the module only. The FK Missions.authorId -> Users exists in the database, but there is no
// Sequelize association to User: other modules are reached only through their index.ts (users.getSummaries).
export function associate(): void {
  Mission.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
  Mission.hasMany(Objective, { foreignKey: 'missionId', as: 'objectives', onDelete: 'CASCADE' });
  Objective.belongsTo(Mission, { foreignKey: 'missionId' });
  MissionAccess.belongsTo(Mission, { foreignKey: 'missionId' });
}

export * from './mission.model';
