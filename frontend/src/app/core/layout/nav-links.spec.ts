import { NAV_LINKS, visibleLinks } from './nav-links';

const labels = (authenticated: boolean, admin: boolean) =>
  visibleLinks(NAV_LINKS, { authenticated, admin }).map((link) => link.label);

describe('visibleLinks', () => {
  it('shows a visitor only the public pages and "Log in"', () => {
    expect(labels(false, false)).toEqual(['Home', 'Explore', 'Log in']);
  });

  it('hides "Log in" and "Admin" from a logged-in player', () => {
    const shown = labels(true, false);
    expect(shown).toContain('My missions');
    expect(shown).toContain('Profile');
    expect(shown).not.toContain('Log in');
    expect(shown).not.toContain('Admin');
  });

  it('shows "Admin" only to an administrator', () => {
    expect(labels(true, true)).toContain('Admin');
    expect(labels(true, true)).not.toContain('Log in');
  });

  it('never shows "Admin" without a session, whatever the role flag says', () => {
    expect(labels(false, true)).not.toContain('Admin');
  });
});
