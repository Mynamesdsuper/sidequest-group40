import { Routes } from '@angular/router';
import { NotificationsPage } from './notifications-page';

// Routes of the feature (owner P2, R06), lazy-loaded from app.routes.ts.
export const NOTIFICATIONS_ROUTES: Routes = [
  { path: '', component: NotificationsPage, title: 'Notifications · SideQuest' },
];
