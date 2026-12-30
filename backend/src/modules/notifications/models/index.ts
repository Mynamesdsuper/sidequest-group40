import type { Sequelize } from 'sequelize';
import { Notification } from './notification.model';
export { Notification } from './notification.model';

export function initModels(sequelize: Sequelize): void {
  Notification.initModel(sequelize);
}
export function associate(): void {}
