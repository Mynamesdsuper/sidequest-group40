import { Routes } from '@angular/router';
import { MyTeamsPage } from './my-teams-page';
import { TeamDetailPage } from './team-detail-page';

// Routes of the feature (owner P3, R10), lazy-loaded from app.routes.ts under /teams (behind authGuard).
export const TEAMS_ROUTES: Routes = [
  { path: '', component: MyTeamsPage, title: 'Teams · SideQuest' },
  { path: ':id', component: TeamDetailPage, title: 'Team · SideQuest' },
];
