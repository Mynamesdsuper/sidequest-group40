/**
 * Main navigation: one link per feature (paths match app.routes.ts). `access` mirrors the route guards, so the
 * menu only offers pages the visitor can open. Hiding a link is only convenience: the guards and the backend
 * still check every request.
 */
export type NavAccess = 'all' | 'guest' | 'user' | 'admin';

export interface NavLink {
  path: string;
  label: string;
  access: NavAccess;
}

export interface NavSession {
  authenticated: boolean;
  admin: boolean;
}

export const NAV_LINKS: readonly NavLink[] = [
  { path: '/', label: 'Home', access: 'all' },
  { path: '/explore', label: 'Explore', access: 'all' },
  { path: '/missions', label: 'My missions', access: 'user' },
  { path: '/participations', label: 'My participations', access: 'user' },
  { path: '/waitlist', label: 'Waiting lists', access: 'user' },
  { path: '/teams', label: 'Teams', access: 'user' },
  { path: '/team-play', label: 'Team play', access: 'user' },
  { path: '/invitations', label: 'Invitations', access: 'user' },
  { path: '/dashboard', label: 'Dashboard', access: 'user' },
  { path: '/notifications', label: 'Notifications', access: 'user' },
  { path: '/profile', label: 'Profile', access: 'user' },
  { path: '/admin', label: 'Admin', access: 'admin' },
  { path: '/auth', label: 'Log in', access: 'guest' },
];

/** The links a visitor with this session may see. */
export function visibleLinks(links: readonly NavLink[], session: NavSession): NavLink[] {
  return links.filter((link) => {
    switch (link.access) {
      case 'all':
        return true;
      case 'guest':
        return !session.authenticated;
      case 'user':
        return session.authenticated;
      case 'admin':
        return session.authenticated && session.admin;
    }
  });
}
