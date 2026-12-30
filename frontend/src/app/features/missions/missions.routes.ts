import { Routes } from '@angular/router';
import { MissionDetailPage } from './mission-detail-page';
import { MissionFormPage } from './mission-form-page';
import { MyMissionsPage } from './my-missions-page';

// Routes of the feature (owner P1, R02), lazy-loaded from app.routes.ts under /missions (behind authGuard).
// `showsMap` makes the shell add the OpenStreetMap credit on the pages with a map.
export const MISSIONS_ROUTES: Routes = [
  { path: '', component: MyMissionsPage, title: 'My missions · SideQuest' },
  { path: 'new', component: MissionFormPage, title: 'New mission · SideQuest', data: { showsMap: true } },
  { path: ':id', component: MissionDetailPage, title: 'Mission · SideQuest', data: { showsMap: true } },
  {
    path: ':id/edit',
    component: MissionFormPage,
    title: 'Edit mission · SideQuest',
    data: { showsMap: true },
  },
];
