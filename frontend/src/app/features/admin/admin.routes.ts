import { Routes } from '@angular/router';
import { AdminUsersPage } from './admin-users-page';

// Routes of the feature (owner P1, R01), lazy-loaded from app.routes.ts under /admin (authGuard + adminGuard).
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'users' },
  { path: 'users', component: AdminUsersPage, title: 'Users · Admin · SideQuest' },
];
