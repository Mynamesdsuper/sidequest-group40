import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize';

// Allowed values, shared by the model, the validation rules and the tests. The database checks the same
// values with CHECK constraints (migration 202612181402-users-create-users).
export const USER_ROLES = ['USER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Nickname format (U2): 3-30 letters, digits or underscores; safe in URLs and mentions. */
export const NICKNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;

/**
 * A SideQuest account (docs/design/data-model.md, "User"). Users are never deleted, only suspended (A-04).
 * This model must never be sent to the client as it is: it holds `passwordHash`, `email` and `fullName`.
 * Responses go through the DTO mappers of the `users` module (public or private profile, A-03).
 */
export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare passwordHash: string;
  declare nickname: string;
  declare fullName: CreationOptional<string | null>;
  declare bio: CreationOptional<string | null>;
  declare city: CreationOptional<string | null>;
  declare avatarUrl: CreationOptional<string | null>;
  declare role: CreationOptional<UserRole>;
  declare status: CreationOptional<UserStatus>;
  /** Copied into every JWT; logout, password change and suspension increment it (A-02). */
  declare tokenVersion: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize): void {
    User.init(
      {
        // The database generates the UUID: the literal goes into the INSERT and Sequelize reads the id back
        // (RETURNING). Without a defaultValue, Sequelize would send id = NULL.
        id: { type: DataTypes.UUID, primaryKey: true, defaultValue: sequelize.literal('gen_random_uuid()') },
        email: { type: DataTypes.STRING(254), allowNull: false },
        passwordHash: { type: DataTypes.STRING(100), allowNull: false },
        nickname: { type: DataTypes.STRING(30), allowNull: false },
        fullName: { type: DataTypes.STRING(100), allowNull: true },
        bio: { type: DataTypes.STRING(500), allowNull: true },
        city: { type: DataTypes.STRING(80), allowNull: true },
        avatarUrl: { type: DataTypes.STRING(500), allowNull: true },
        role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'USER' },
        status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'ACTIVE' },
        tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'Users' },
    );
  }
}
