import { HttpErrorResponse } from '@angular/common/http';
import { grantErrorMessage, revokedMessage } from './mission-access-panel';
import type { AccessEntry } from './missions.api';

// R07 (P1): what the author reads when the server refuses a grant.

const refused = (status: number, code?: string) =>
  new HttpErrorResponse({ status, error: code ? { error: { code, message: 'x', details: {} } } : null });

describe('grantErrorMessage', () => {
  it('explains each refusal of POST /missions/{id}/access', () => {
    expect(grantErrorMessage(refused(404, 'NOT_FOUND'))).toBe('There is no user with this nickname.');
    expect(grantErrorMessage(refused(409, 'ALREADY_GRANTED'))).toBe('This user can already see the mission.');
    expect(grantErrorMessage(refused(409, 'MISSION_NOT_RESTRICTED'))).toContain('restricted');
    expect(grantErrorMessage(refused(400, 'VALIDATION_ERROR'))).toContain('You are the author');
  });

  it('falls back to a generic message', () => {
    expect(grantErrorMessage(refused(500))).toBe('The access could not be granted.');
    expect(grantErrorMessage(new Error('offline'))).toBe('The access could not be granted.');
  });
});

describe('revokedMessage (MA1)', () => {
  const entry = (source: 'MANUAL' | 'INVITE'): AccessEntry => ({
    user: { id: 'u1', nickname: 'erin', avatarUrl: null },
    source,
    grantedAt: '2027-01-01T10:00:00.000Z',
  });

  it('says the user lost access when the MANUAL grant was the only one', () => {
    expect(revokedMessage('erin', [entry('MANUAL')])).toBe('erin can no longer see the mission.');
  });

  it('says the invitation still gives access when an INVITE grant remains', () => {
    expect(revokedMessage('erin', [entry('MANUAL'), entry('INVITE')])).toContain('through their invitation');
  });
});
