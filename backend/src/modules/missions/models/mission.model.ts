import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { AccessSource } from '../../../shared/ports';

// Allowed values, shared by the models, the validation rules, the domain classes and the tests. The database
// checks the same values with CHECK constraints (migration 202612301230-missions-create-missions).
export const MISSION_MODES = ['ORDINARY', 'SECRET_TIMED'] as const;
export type MissionMode = (typeof MISSION_MODES)[number];

export const MISSION_STATUSES = ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] as const;
export type MissionStatus = (typeof MISSION_STATUSES)[number];

export const MISSION_VISIBILITIES = ['PUBLIC', 'RESTRICTED'] as const;
export type MissionVisibility = (typeof MISSION_VISIBILITIES)[number];

export const PARTICIPATION_TYPES = ['INDIVIDUAL', 'TEAM'] as const;
export type ParticipationType = (typeof PARTICIPATION_TYPES)[number];

export const VERIFICATION_TYPES = ['SELF', 'ANSWER', 'TEXT_PROOF', 'IMAGE_PROOF'] as const;
export type VerificationType = (typeof VERIFICATION_TYPES)[number];

export const ACCESS_SOURCES = ['MANUAL', 'INVITE'] as const satisfies readonly AccessSource[];

/** A fixed, seeded category (A-23). */
export class Category extends Model<InferAttributes<Category>, InferCreationAttributes<Category>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    Category.init(
      {
        id: { type: DataTypes.UUID, primaryKey: true, defaultValue: sequelize.literal('gen_random_uuid()') },
        name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'Categories' },
    );
  }
}

/**
 * One objective of a mission (docs/design/data-model.md, "Objective"). `answerHash` is the bcrypt hash of the
 * normalized answer (O2): it never leaves the server. Responses go through the DTO mappers of this module.
 */
export class Objective extends Model<InferAttributes<Objective>, InferCreationAttributes<Objective>> {
  declare id: CreationOptional<string>;
  declare missionId: ForeignKey<string>;
  declare position: number;
  declare title: string;
  declare description: string;
  declare verificationType: VerificationType;
  declare answerHash: CreationOptional<string | null>;
  declare points: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    Objective.init(
      {
        id: { type: DataTypes.UUID, primaryKey: true, defaultValue: sequelize.literal('gen_random_uuid()') },
        missionId: { type: DataTypes.UUID, allowNull: false },
        position: { type: DataTypes.INTEGER, allowNull: false },
        title: { type: DataTypes.STRING(120), allowNull: false },
        description: { type: DataTypes.STRING(2000), allowNull: false },
        verificationType: { type: DataTypes.STRING(20), allowNull: false },
        answerHash: { type: DataTypes.STRING(100), allowNull: true },
        points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'Objectives' },
    );
  }
}

/**
 * A mission (docs/design/data-model.md, "Mission"). `version: true` turns on the optimistic lock of A-06:
 * every UPDATE adds `WHERE version = <read value>` and increments it, so an edit and an acceptance that read the
 * same row cannot both win (Sequelize throws OptimisticLockError, turned into 409 VERSION_CONFLICT).
 */
export class Mission extends Model<InferAttributes<Mission>, InferCreationAttributes<Mission>> {
  declare id: CreationOptional<string>;
  declare authorId: string;
  declare title: string;
  declare teaser: string;
  declare description: string;
  declare categoryId: string;
  declare mode: MissionMode;
  declare timeLimitSec: CreationOptional<number | null>;
  declare lat: CreationOptional<number | null>;
  declare lng: CreationOptional<number | null>;
  declare placeName: CreationOptional<string | null>;
  declare conditions: CreationOptional<string | null>;
  declare status: CreationOptional<MissionStatus>;
  declare visibility: CreationOptional<MissionVisibility>;
  declare participationType: CreationOptional<ParticipationType>;
  declare minTeamSize: CreationOptional<number | null>;
  declare maxTeamSize: CreationOptional<number | null>;
  declare minContributors: CreationOptional<number | null>;
  declare maxParticipants: CreationOptional<number | null>;
  declare maxAttempts: CreationOptional<number>;
  declare publishedAt: CreationOptional<Date | null>;
  declare version: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare objectives?: NonAttribute<Objective[]>;
  declare category?: NonAttribute<Category>;

  static initModel(sequelize: Sequelize): void {
    Mission.init(
      {
        id: { type: DataTypes.UUID, primaryKey: true, defaultValue: sequelize.literal('gen_random_uuid()') },
        authorId: { type: DataTypes.UUID, allowNull: false },
        title: { type: DataTypes.STRING(100), allowNull: false },
        teaser: { type: DataTypes.STRING(280), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        categoryId: { type: DataTypes.UUID, allowNull: false },
        mode: { type: DataTypes.STRING(20), allowNull: false },
        timeLimitSec: { type: DataTypes.INTEGER, allowNull: true },
        lat: { type: DataTypes.DOUBLE, allowNull: true },
        lng: { type: DataTypes.DOUBLE, allowNull: true },
        placeName: { type: DataTypes.STRING(120), allowNull: true },
        conditions: { type: DataTypes.STRING(1000), allowNull: true },
        status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'DRAFT' },
        visibility: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'PUBLIC' },
        participationType: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'INDIVIDUAL' },
        minTeamSize: { type: DataTypes.INTEGER, allowNull: true },
        maxTeamSize: { type: DataTypes.INTEGER, allowNull: true },
        minContributors: { type: DataTypes.INTEGER, allowNull: true },
        maxParticipants: { type: DataTypes.INTEGER, allowNull: true },
        maxAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'Missions', version: true },
    );
  }
}

/** One grant of the allow-list of a RESTRICTED mission (A-16). Written only through MissionAccessPort (R07). */
export class MissionAccess extends Model<
  InferAttributes<MissionAccess>,
  InferCreationAttributes<MissionAccess>
> {
  declare missionId: string;
  declare userId: string;
  declare source: AccessSource;
  declare grantedAt: Date;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    MissionAccess.init(
      {
        missionId: { type: DataTypes.UUID, primaryKey: true },
        userId: { type: DataTypes.UUID, primaryKey: true },
        source: { type: DataTypes.STRING(10), primaryKey: true },
        grantedAt: { type: DataTypes.DATE, allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'MissionAccesses' },
    );
  }
}
