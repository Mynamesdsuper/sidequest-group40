import { HttpErrorResponse } from '@angular/common/http';
import { grantErrorMessage } from './mission-access-panel';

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
