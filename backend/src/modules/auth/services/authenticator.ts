import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../../shared/errors';
import type { Viewer } from '../../../shared/ports';
import type { AuthState } from '../../users';
import type { TokenService } from '../domain/token-service';

/** What the Authenticator needs from the `users` module (Dependency Injection, see index.ts). */
export interface AuthStateReader {
  getAuthState(id: string): Promise<AuthState | null>;
}

const BEARER = /^Bearer ([A-Za-z0-9_\-.]+)$/;

/**
 * Turns the token of a request into the `Viewer` (module-contracts.md, decision 6) and puts it in
 * `res.locals.viewer`. Services take the user ONLY from there, never from the body or the URL.
 *
 * A token is accepted only if all of these hold:
 * 1. the signature and the expiry are valid (TokenService);
 * 2. the user still exists and is ACTIVE (a suspended user is logged out at once, A-04);
 * 3. the tokenVersion in the token equals the one in the database: logout, password change and suspension
 *    increment it, so the older tokens stop working (A-02).
 * The role in the Viewer is read from the database, not from the token: promoting or demoting an admin
 * takes effect at the next request.
 */
export class Authenticator {
  constructor(
    private readonly tokens: TokenService,
    private readonly users: AuthStateReader,
  ) {}

  /** Only for logged-in users: 401 without a valid token. */
  readonly requireAuth: RequestHandler = async (req, res, next) => {
    const token = this.readToken(req);
    if (token === null) throw new UnauthorizedError();
    res.locals.viewer = await this.authenticateToken(token);
    next();
  };

  /**
   * Guests allowed: without a token the viewer is null. A token that is present but no longer valid still
   * gives 401, so the client learns that its session has ended instead of silently browsing as a guest.
   */
  readonly optionalAuth: RequestHandler = async (req, res, next) => {
    const token = this.readToken(req);
    res.locals.viewer = token === null ? null : await this.authenticateToken(token);
    next();
  };

  /** Goes after requireAuth: 403 when the logged-in user does not have the role. */
  requireRole(role: Viewer['role']): RequestHandler {
    return (_req: Request, res: Response, next: NextFunction) => {
      const viewer = res.locals.viewer as Viewer | null | undefined;
      if (!viewer) throw new UnauthorizedError();
      if (viewer.role !== role) throw new ForbiddenError();
      next();
    };
  }

  /** The token of the "Authorization: Bearer <token>" header; null when there is no such header. */
  private readToken(req: Request): string | null {
    const header = req.headers.authorization;
    if (header === undefined) return null;
    const match = BEARER.exec(header);
    if (!match)
      throw new UnauthorizedError('The Authorization header must be "Bearer <token>"', 'INVALID_TOKEN');
    return match[1];
  }

  /**
   * The rule above for one token, wherever it comes from: the HTTP header (the middleware) or the Socket.IO
   * handshake (`notifications`, R06A, contract-change #98). One rule, so HTTP and sockets cannot drift apart.
   * Throws 401 UnauthorizedError INVALID_TOKEN; a missing token is the caller's case.
   */
  async authenticateToken(token: string): Promise<Viewer> {
    const claims = this.tokens.verify(token); // 401 INVALID_TOKEN if forged or expired
    const state = await this.users.getAuthState(claims.sub);
    if (!state || state.status !== 'ACTIVE' || state.tokenVersion !== claims.tv) {
      throw new UnauthorizedError('The token is not valid or has expired', 'INVALID_TOKEN');
    }
    return { id: state.id, role: state.role };
  }
}
