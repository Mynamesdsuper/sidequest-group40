import { DataTypes } from 'sequelize';
import type { MigrationContext } from '../../shared/db';

// R02 (P1): the tables of the `missions` module, as frozen in docs/design/data-model.md: Categories, Missions,
// Objectives and MissionAccesses (the allow-list of RESTRICTED missions, filled by R07 and R08).
// PostgreSQL runs DDL inside transactions, so the tables, their CHECKs and their indexes are created all or nothing.

const uuidPk = (qi: MigrationContext['context']) => ({
  type: DataTypes.UUID,
  primaryKey: true,
  allowNull: false,
  defaultValue: qi.sequelize.literal('gen_random_uuid()'),
});

/** Foreign keys are ON DELETE RESTRICT (G1), except Objective -> Mission (CASCADE, only DRAFTs are deleted). */
const fk = (table: string, onDelete: 'RESTRICT' | 'CASCADE' = 'RESTRICT') => ({
  type: DataTypes.UUID,
  allowNull: false,
  references: { model: table, key: 'id' },
  onUpdate: 'CASCADE',
  onDelete,
});

const timestamps = {
  createdAt: { type: DataTypes.DATE, allowNull: false },
  updatedAt: { type: DataTypes.DATE, allowNull: false },
};

export async function up({ context: qi }: MigrationContext): Promise<void> {
  await qi.sequelize.transaction(async (transaction) => {
    // --- Categories: a fixed seeded list (A-23) ---------------------------------------------------------
    await qi.createTable(
      'Categories',
      {
        id: uuidPk(qi),
        name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
        ...timestamps,
      },
      { transaction },
    );

    // --- Missions -------------------------------------------------------------------------------------------
    await qi.createTable(
      'Missions',
      {
        id: uuidPk(qi),
        authorId: fk('Users'),
        title: { type: DataTypes.STRING(100), allowNull: false },
        teaser: { type: DataTypes.STRING(280), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        categoryId: fk('Categories'),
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
        maxParticipants: { type: DataTypes.INTEGER, allowNull: true }, // NULL = unlimited (A-18)
        maxAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
        publishedAt: { type: DataTypes.DATE, allowNull: true },
        version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // optimistic lock (A-06)
        ...timestamps,
      },
      { transaction },
    );

    // Enums as varchar + CHECK (G3); the rules M1-M5 of the data model.
    await qi.sequelize.query(
      `ALTER TABLE "Missions"
         ADD CONSTRAINT "Missions_title_length_check" CHECK (char_length("title") >= 3),
         ADD CONSTRAINT "Missions_description_length_check" CHECK (char_length("description") <= 5000),
         ADD CONSTRAINT "Missions_mode_check" CHECK ("mode" IN ('ORDINARY', 'SECRET_TIMED')),
         ADD CONSTRAINT "Missions_status_check" CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED')),
         ADD CONSTRAINT "Missions_visibility_check" CHECK ("visibility" IN ('PUBLIC', 'RESTRICTED')),
         ADD CONSTRAINT "Missions_participation_type_check" CHECK ("participationType" IN ('INDIVIDUAL', 'TEAM')),
         ADD CONSTRAINT "Missions_time_limit_range_check" CHECK ("timeLimitSec" BETWEEN 60 AND 604800),
         ADD CONSTRAINT "Missions_secret_time_limit_check" CHECK ("mode" <> 'SECRET_TIMED' OR "timeLimitSec" IS NOT NULL),
         ADD CONSTRAINT "Missions_location_pair_check" CHECK (("lat" IS NULL) = ("lng" IS NULL)),
         ADD CONSTRAINT "Missions_lat_check" CHECK ("lat" BETWEEN -90 AND 90),
         ADD CONSTRAINT "Missions_lng_check" CHECK ("lng" BETWEEN -180 AND 180),
         ADD CONSTRAINT "Missions_max_participants_check" CHECK ("maxParticipants" >= 1),
         ADD CONSTRAINT "Missions_max_attempts_check" CHECK ("maxAttempts" BETWEEN 1 AND 3),
         ADD CONSTRAINT "Missions_team_sizes_check" CHECK (
           ("participationType" = 'INDIVIDUAL'
              AND "minTeamSize" IS NULL AND "maxTeamSize" IS NULL AND "minContributors" IS NULL)
           OR ("participationType" = 'TEAM'
              AND "minTeamSize" IS NOT NULL AND "maxTeamSize" IS NOT NULL AND "minContributors" IS NOT NULL
              AND 1 <= "minTeamSize" AND "minTeamSize" <= "maxTeamSize" AND "maxTeamSize" <= 6
              AND 1 <= "minContributors" AND "minContributors" <= "minTeamSize"))`,
      { transaction },
    );

    // Indexes (G2, M6): PostgreSQL does not index FK columns by itself.
    await qi.addIndex('Missions', ['status', 'visibility'], { transaction });
    await qi.addIndex('Missions', ['categoryId'], { transaction });
    await qi.addIndex('Missions', ['authorId'], { transaction });
    await qi.addIndex('Missions', ['lat', 'lng'], { transaction });

    // --- Objectives -----------------------------------------------------------------------------------------
    await qi.createTable(
      'Objectives',
      {
        id: uuidPk(qi),
        missionId: fk('Missions', 'CASCADE'),
        position: { type: DataTypes.INTEGER, allowNull: false },
        title: { type: DataTypes.STRING(120), allowNull: false },
        description: { type: DataTypes.STRING(2000), allowNull: false },
        verificationType: { type: DataTypes.STRING(20), allowNull: false },
        answerHash: { type: DataTypes.STRING(100), allowNull: true }, // bcrypt, never serialized (O2)
        points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
        ...timestamps,
      },
      { transaction },
    );
    await qi.sequelize.query(
      `ALTER TABLE "Objectives"
         ADD CONSTRAINT "Objectives_position_check" CHECK ("position" >= 1),
         ADD CONSTRAINT "Objectives_verification_type_check"
           CHECK ("verificationType" IN ('SELF', 'ANSWER', 'TEXT_PROOF', 'IMAGE_PROOF')),
         ADD CONSTRAINT "Objectives_answer_hash_check" CHECK (("verificationType" = 'ANSWER') = ("answerHash" IS NOT NULL)),
         ADD CONSTRAINT "Objectives_points_check" CHECK ("points" BETWEEN 0 AND 100)`,
      { transaction },
    );
    // Also covers the FK missionId (first column), so no extra index.
    await qi.addIndex('Objectives', ['missionId', 'position'], {
      unique: true,
      name: 'Objectives_mission_position_unique',
      transaction,
    });

    // --- MissionAccesses: allow-list of RESTRICTED missions (A-16, MA1) ------------------------------------
    await qi.createTable(
      'MissionAccesses',
      {
        missionId: { ...fk('Missions'), primaryKey: true },
        userId: { ...fk('Users'), primaryKey: true },
        source: { type: DataTypes.STRING(10), allowNull: false, primaryKey: true },
        grantedAt: { type: DataTypes.DATE, allowNull: false },
        ...timestamps,
      },
      { transaction },
    );
    await qi.sequelize.query(
      `ALTER TABLE "MissionAccesses" ADD CONSTRAINT "MissionAccesses_source_check" CHECK ("source" IN ('MANUAL', 'INVITE'))`,
      { transaction },
    );
    await qi.addIndex('MissionAccesses', ['userId'], { transaction });
  });
}

export async function down({ context: qi }: MigrationContext): Promise<void> {
  await qi.sequelize.transaction(async (transaction) => {
    await qi.dropTable('MissionAccesses', { transaction });
    await qi.dropTable('Objectives', { transaction });
    await qi.dropTable('Missions', { transaction });
    await qi.dropTable('Categories', { transaction });
  });
}
