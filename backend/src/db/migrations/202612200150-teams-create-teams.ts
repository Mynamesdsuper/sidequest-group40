import { DataTypes } from 'sequelize';
import type { MigrationContext } from '../../shared/db';

// R10 (P3): the tables of the `teams` module, as frozen in docs/design/data-model.md ("P3 entities"):
// Teams, TeamMemberships, TeamInvitations. TeamProgressEvents comes with R11/R12.
// PostgreSQL runs DDL inside transactions, so everything is created all or nothing.
export async function up({ context: qi }: MigrationContext): Promise<void> {
  const uuidPk = {
    type: DataTypes.UUID,
    primaryKey: true,
    allowNull: false,
    defaultValue: qi.sequelize.literal('gen_random_uuid()'),
  };
  // Users are never deleted (A-04) and teams are kept after disbanding (A-19): RESTRICT everywhere.
  const fk = (table: string) => ({
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: table, key: 'id' },
    onUpdate: 'CASCADE',
    onDelete: 'RESTRICT',
  });
  const timestamps = {
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
  };

  await qi.sequelize.transaction(async (transaction) => {
    const sql = (query: string) => qi.sequelize.query(query, { transaction });

    await qi.createTable(
      'Teams',
      {
        id: uuidPk,
        name: { type: DataTypes.STRING(30), allowNull: false },
        createdById: fk('Users'),
        disbandedAt: { type: DataTypes.DATE, allowNull: true },
        ...timestamps,
      },
      { transaction },
    );
    await sql(
      `ALTER TABLE "Teams" ADD CONSTRAINT "Teams_name_length_check" CHECK (char_length("name") BETWEEN 3 AND 30)`,
    );
    // T1: a name is unique (case-insensitive, G4) among active teams; a disbanded team frees its name.
    await sql(
      `CREATE UNIQUE INDEX "Teams_name_lower_active_unique" ON "Teams" (lower("name")) WHERE "disbandedAt" IS NULL`,
    );
    await sql(`CREATE INDEX "Teams_createdById" ON "Teams" ("createdById")`);

    await qi.createTable(
      'TeamMemberships',
      {
        id: uuidPk,
        teamId: fk('Teams'),
        userId: fk('Users'),
        role: { type: DataTypes.STRING(10), allowNull: false },
        joinedAt: { type: DataTypes.DATE, allowNull: false },
        leftAt: { type: DataTypes.DATE, allowNull: true },
        ...timestamps,
      },
      { transaction },
    );
    await sql(
      `ALTER TABLE "TeamMemberships" ADD CONSTRAINT "TeamMemberships_role_check" CHECK ("role" IN ('TEAM_ADMIN', 'MEMBER'))`,
    );
    // TM1: one active membership per user and team; old rows stay as history.
    await sql(
      `CREATE UNIQUE INDEX "TeamMemberships_active_unique" ON "TeamMemberships" ("teamId", "userId") WHERE "leftAt" IS NULL`,
    );
    // One active TEAM_ADMIN per team.
    await sql(
      `CREATE UNIQUE INDEX "TeamMemberships_one_admin" ON "TeamMemberships" ("teamId") WHERE "role" = 'TEAM_ADMIN' AND "leftAt" IS NULL`,
    );
    await sql(`CREATE INDEX "TeamMemberships_teamId" ON "TeamMemberships" ("teamId")`);
    await sql(`CREATE INDEX "TeamMemberships_userId" ON "TeamMemberships" ("userId")`);

    await qi.createTable(
      'TeamInvitations',
      {
        id: uuidPk,
        teamId: fk('Teams'),
        inviterId: fk('Users'),
        inviteeId: fk('Users'),
        status: { type: DataTypes.STRING(10), allowNull: false },
        respondedAt: { type: DataTypes.DATE, allowNull: true },
        ...timestamps,
      },
      { transaction },
    );
    await sql(
      `ALTER TABLE "TeamInvitations"
         ADD CONSTRAINT "TeamInvitations_status_check" CHECK ("status" IN ('PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED')),
         ADD CONSTRAINT "TeamInvitations_team_invitee_unique" UNIQUE ("teamId", "inviteeId")`,
    );
    await sql(`CREATE INDEX "TeamInvitations_inviteeId_status" ON "TeamInvitations" ("inviteeId", "status")`);
    await sql(`CREATE INDEX "TeamInvitations_inviterId" ON "TeamInvitations" ("inviterId")`);
  });
}

export async function down({ context: qi }: MigrationContext): Promise<void> {
  await qi.dropTable('TeamInvitations');
  await qi.dropTable('TeamMemberships');
  await qi.dropTable('Teams');
}
