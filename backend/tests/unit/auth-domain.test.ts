import jwt from 'jsonwebtoken';
import type { Clock } from '../../src/shared/clock';
import { UnauthorizedError } from '../../src/shared/errors';
import { BcryptPasswordHasher } from '../../src/modules/auth/domain/password-hasher';
import { PasswordPolicy } from '../../src/modules/auth/domain/password-policy';
import { TokenService } from '../../src/modules/auth/domain/token-service';

// R01 (P1): unit tests of the auth domain classes (no database, no HTTP).

/** A clock the test moves by hand. */
class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
  advanceSeconds(s: number): void {
    this.current = new Date(this.current.getTime() + s * 1000);
  }
}

describe('BcryptPasswordHasher', () => {
  // Cost 4 (the minimum) keeps the tests fast; the algorithm is the same as in production.
  const hasher = new BcryptPasswordHasher(4);

  test('never returns the password, and verifies only the right one', async () => {
    const hash = await hasher.hash('Password123!');
    expect(hash).not.toContain('Password123!');
    expect(hash).toMatch(/^\$2[aby]\$04\$/);
    expect(await hasher.verify('Password123!', hash)).toBe(true);
    expect(await hasher.verify('password123!', hash)).toBe(false);
  });

  test('two hashes of the same password differ (random salt)', async () => {
    expect(await hasher.hash('same-password')).not.toBe(await hasher.hash('same-password'));
  });
});

describe('PasswordPolicy', () => {
  const policy = new PasswordPolicy();

  test('accepts 8 characters up to 72 bytes', () => {
    expect(policy.isValid('12345678')).toBe(true);
    expect(policy.isValid('a'.repeat(72))).toBe(true);
  });

  test('refuses passwords that are too short', () => {
    expect(policy.check('1234567')).toEqual(['must be at least 8 characters long']);
  });

  test('counts bytes, not characters: bcrypt would ignore what is after the 72nd byte', () => {
    expect(policy.isValid('a'.repeat(73))).toBe(false);
    // 37 "è" = 37 characters but 74 bytes in UTF-8.
    expect(policy.check('è'.repeat(37))).toEqual(['must be at most 72 bytes long']);
  });
});

describe('TokenService', () => {
  const secret = 'test-secret-1234';
  const start = new Date('2026-12-18T10:00:00Z');
  const alice = { id: '00000000-0000-4000-8000-000000000002', role: 'USER' as const, tokenVersion: 3 };

  const expectInvalid = (fn: () => unknown) => {
    expect(fn).toThrow(UnauthorizedError);
    try {
      fn();
    } catch (e) {
      expect((e as UnauthorizedError).code).toBe('INVALID_TOKEN');
    }
  };

  test('issues a token whose claims are the id, the role and the tokenVersion', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    const claims = tokens.verify(tokens.issue(alice));
    expect(claims).toEqual({ sub: alice.id, role: 'USER', tv: 3 });
  });

  test('puts no personal data in the token', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    const payload = jwt.decode(tokens.issue(alice)) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'role', 'sub', 'tv']);
  });

  test('uses the server Clock: valid just before 2 h, expired just after (A-02)', () => {
    const clock = new FakeClock(start);
    const tokens = new TokenService(secret, '2h', clock);
    const token = tokens.issue(alice);
    clock.advanceSeconds(2 * 3600 - 1);
    expect(tokens.verify(token).sub).toBe(alice.id);
    clock.advanceSeconds(2);
    expectInvalid(() => tokens.verify(token));
  });

  test('refuses a token signed with another secret', () => {
    const clock = new FakeClock(start);
    const forged = new TokenService('another-secret-99', '2h', clock).issue(alice);
    expectInvalid(() => new TokenService(secret, '2h', clock).verify(forged));
  });

  test('refuses a token whose payload was changed (e.g. role USER -> ADMIN)', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    const [header, , signature] = tokens.issue(alice).split('.');
    const fakePayload = Buffer.from(JSON.stringify({ sub: alice.id, role: 'ADMIN', tv: 3 })).toString('base64url');
    expectInvalid(() => tokens.verify(`${header}.${fakePayload}.${signature}`));
  });

  test('refuses an unsigned token ("alg": "none")', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    const unsigned = jwt.sign({ sub: alice.id, role: 'ADMIN', tv: 3 }, '', { algorithm: 'none' });
    expectInvalid(() => tokens.verify(unsigned));
  });

  test('refuses a correctly signed token without the expected claims', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    const iat = Math.floor(start.getTime() / 1000);
    const noVersion = jwt.sign({ sub: alice.id, role: 'USER', iat }, secret, { expiresIn: '2h' });
    expectInvalid(() => tokens.verify(noVersion));
  });

  test('refuses garbage', () => {
    const tokens = new TokenService(secret, '2h', new FakeClock(start));
    expectInvalid(() => tokens.verify('not-a-jwt'));
  });
});
