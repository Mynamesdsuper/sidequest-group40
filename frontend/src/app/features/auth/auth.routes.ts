import { Routes } from '@angular/router';
import { LoginPage } from './login-page';
import { RegisterPage } from './register-page';

// Routes of the feature (owner P1, R01), lazy-loaded from app.routes.ts under /auth.
export const AUTH_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginPage, title: 'Log in · SideQuest' },
  { path: 'register', component: RegisterPage, title: 'Sign up · SideQuest' },
];
