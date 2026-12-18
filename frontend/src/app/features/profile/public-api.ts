// Public API of the feature 'profile' (owner P1): the ONLY file other features may import from.
// Other features link to a user's page with routerLink="['/profile', userId]".
export { ProfileApi, type PublicProfile } from './profile.api';
