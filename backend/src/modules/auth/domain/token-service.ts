import jwt from 'jsonwebtoken';
import type { Clock } from '../../../shared/clock';
import { UnauthorizedError } from '../../../shared/errors';
import type { Viewer } from '../../../shared/ports';

/** USER or ADMIN: the same roles as the shared Viewer (shared/ports), so `auth` does not import `users`. */
type UserRole = Viewer['role'];

/** What the server puts inside the token. Only identifiers: never email, name or password hash. */
export interface TokenClaims {
  /** The user id ("subject", standard JWT claim). */
  sub: string;
  role: UserRole;
  /** The user's tokenVersion when the token was issued (A-02). */
  tv: number;
}

/** The fields of a user that the token needs. */
export interface TokenSubject {
  id: string;
  role: UserRole;
  tokenVersion: number;
}

const ALGORITHM = 'HS256';

/**
 * Issues and verifies the JWT access tokens (A-02, ADR 0006: `jsonwebtoken`, secret in TOKEN_SECRET).
 *
 * The token alone is not enough to be logged in: the middleware also compares `tv` with the user's current
 * tokenVersion in the database. Logout, password change and suspension increment it, so every token issued
 * before stops working: a real server-side logout without a session table.
 *
 * Time comes from the server Clock (never Date.now()), so tests can move it forward to check expiry.
 */
export class TokenService {
  constructor(
    private readonly secret: string,
    /** Lifetime in the `jsonwebtoken` format, e.g. "2h" (TOKEN_EXPIRES_IN). */
    private readonly expiresIn: string,
    private readonly clock: Clock,
  ) {}

  issue(subject: TokenSubject): string {
    const claims: TokenClaims & { iat: number } = {
      sub: subject.id,
      role: subject.role,
      tv: subject.tokenVersion,
      // jsonwebtoken computes `exp` from `iat`, so both come from our Clock.
      iat: this.nowInSeconds(),
    };
    return jwt.sign(claims, this.secret, {
      algorithm: ALGORITHM,
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  /**
   * Checks signature and expiry and returns the claims. Any problem (expired, forged, malformed) gives the
   * same 401 INVALID_TOKEN: the client does not need to know which check failed.
   */
  verify(token: string): TokenClaims {
    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, this.secret, {
        // Only HS256: refuses tokens with "alg": "none" or another algorithm chosen by an attacker.
        algorithms: [ALGORITHM],
        clockTimestamp: this.nowInSeconds(),
      });
    } catch {
      throw new UnauthorizedError('The token is not valid or has expired', 'INVALID_TOKEN');
    }
    if (!TokenService.hasValidClaims(payload)) {
      throw new UnauthorizedError('The token is not valid or has expired', 'INVALID_TOKEN');
    }
    return { sub: payload.sub, role: payload.role, tv: payload.tv };
  }

  private nowInSeconds(): number {
    return Math.floor(this.clock.now().getTime() / 1000);
  }

  private static hasValidClaims(payload: unknown): payload is TokenClaims {
    if (typeof payload !== 'object' || payload === null) return false;
    const p = payload as Record<string, unknown>;
    return (
      typeof p.sub === 'string' &&
      (p.role === 'USER' || p.role === 'ADMIN') &&
      typeof p.tv === 'number' &&
      Number.isInteger(p.tv)
    );
  }
}
