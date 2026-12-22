import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize';

// Allowed values, shared by the models, the validation rules and the tests. The database checks the same
// values with CHECK constraints (migration 202612200150-teams-create-teams).
export const TEAM_ROLES = ['TEAM_ADMIN', 'MEMBER'] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const TEAM_INVITATION_STATUSES = ['PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED'] as const;
export type TeamInvitationStatus = (typeof TEAM_INVITATION_STATUSES)[number];

const uuidPk = (sequelize: Sequelize) => ({
  type: DataTypes.UUID,
  primaryKey: true,
  defaultValue: sequelize.literal('gen_random_uuid()'),
});

/** A team (A-19). Disbanded teams are kept, because their participations reference them (R11). */
export class Team extends Model<InferAttributes<Team>, InferCreationAttributes<Team>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare createdById: string;
  declare disbandedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    Team.init(
      {
        id: uuidPk(sequelize),
        name: { type: DataTypes.STRING(30), allowNull: false },
        createdById: { type: DataTypes.UUID, allowNull: false },
        disbandedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'Teams' },
    );
  }
}

/** One stay of a user in a team (TM1): leaving sets leftAt, rejoining creates a new row. */
export class TeamMembership extends Model<
  InferAttributes<TeamMembership>,
  InferCreationAttributes<TeamMembership>
> {
  declare id: CreationOptional<string>;
  declare teamId: string;
  declare userId: string;
  declare role: TeamRole;
  declare joinedAt: Date;
  declare leftAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    TeamMembership.init(
      {
        id: uuidPk(sequelize),
        teamId: { type: DataTypes.UUID, allowNull: false },
        userId: { type: DataTypes.UUID, allowNull: false },
        role: { type: DataTypes.STRING(10), allowNull: false },
        joinedAt: { type: DataTypes.DATE, allowNull: false },
        leftAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'TeamMemberships' },
    );
  }
}

/** One row per (team, invitee), reopened as PENDING on a new invitation (TI1). */
export class TeamInvitation extends Model<
  InferAttributes<TeamInvitation>,
  InferCreationAttributes<TeamInvitation>
> {
  declare id: CreationOptional<string>;
  declare teamId: string;
  declare inviterId: string;
  declare inviteeId: string;
  declare status: TeamInvitationStatus;
  declare respondedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    TeamInvitation.init(
      {
        id: uuidPk(sequelize),
        teamId: { type: DataTypes.UUID, allowNull: false },
        inviterId: { type: DataTypes.UUID, allowNull: false },
        inviteeId: { type: DataTypes.UUID, allowNull: false },
        status: { type: DataTypes.STRING(10), allowNull: false },
        respondedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'TeamInvitations' },
    );
  }
}
