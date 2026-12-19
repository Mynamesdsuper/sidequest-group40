import type { Sequelize } from 'sequelize';
import { User } from './user.model';

// Sequelize models of the `users` module, registered by shared/db/models.ts.
export function initModels(sequelize: Sequelize): void {
  User.initModel(sequelize);
}

// `User` has no associations of its own: the other modules point to it (Missions.authorId, …) and declare
// their associations in their own associate().
export function associate(): void {}

export { User, USER_ROLES, USER_STATUSES, NICKNAME_PATTERN } from './user.model';
export type { UserRole, UserStatus } from './user.model';
