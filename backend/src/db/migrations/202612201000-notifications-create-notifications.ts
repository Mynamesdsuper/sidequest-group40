import { DataTypes } from 'sequelize';
import type { MigrationContext } from '../../shared/db';

export async function up({ context: qi }: MigrationContext): Promise<void> {
  await qi.sequelize.transaction(async (transaction) => {
    await qi.createTable(
      'Notifications',
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: qi.sequelize.literal('gen_random_uuid()'),
        },
        userId: {
          type: DataTypes.UUID,
          references: { model: 'Users', key: 'id' },
          onDelete: 'RESTRICT',
          allowNull: false,
        },
        type: { type: DataTypes.STRING(50), allowNull: false },
        payload: { type: DataTypes.JSONB, allowNull: false },
        readAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
        updatedAt: { type: DataTypes.DATE, allowNull: false },
      },
      { transaction },
    );

    // Only the notification types of docs/api/realtime-events.md §4 (A-15).
    await qi.sequelize.query(
      `ALTER TABLE "Notifications"
         ADD CONSTRAINT "Notifications_type_check" CHECK ("type" IN (
           'mission.accepted',
           'participation.status.changed',
           'proof.reviewed',
           'invitation.received',
           'invitation.responded',
           'invitation.revoked',
           'waitlist.offered',
           'waitlist.offer.expired',
           'team.invitation.received',
           'team.member.joined',
           'team.member.left'
         ))`,
      { transaction },
    );

    // The list of a user, newest first.
    await qi.sequelize.query(
      `CREATE INDEX "Notifications_userId_createdAt_idx" ON "Notifications" ("userId", "createdAt" DESC)`,
      { transaction },
    );
    // The unread badge: only the unread rows are in the index.
    await qi.sequelize.query(
      `CREATE INDEX "Notifications_unread_idx" ON "Notifications" ("userId") WHERE "readAt" IS NULL`,
      { transaction },
    );
  });
}

export async function down({ context: qi }: MigrationContext): Promise<void> {
  await qi.dropTable('Notifications');
}
