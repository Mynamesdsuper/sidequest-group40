import { Routes } from '@angular/router';
import { MyProfilePage } from './my-profile-page';
import { PublicProfilePage } from './public-profile-page';

// Routes of the feature (owner P1, R01), lazy-loaded from app.routes.ts under /profile (behind authGuard).
export const PROFILE_ROUTES: Routes = [
  { path: '', component: MyProfilePage, title: 'My profile · SideQuest' },
  { path: ':id', component: PublicProfilePage, title: 'Profile · SideQuest' },
];
