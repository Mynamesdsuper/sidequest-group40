import type { RequestHandler } from 'express';
import { getConfig } from '../../shared/config';
import type { ModuleContext, ModuleDefinition } from '../../shared/module';
import type { Viewer } from '../../shared/ports';
import * as users from '../users';
import { AuthController } from './auth.controller';
import { createAuthRateLimits } from './auth.rate-limits';
import { createAuthRouter } from './auth.routes';
import { BcryptPasswordHasher } from './domain/password-hasher';
import { TokenService } from './domain/token-service';
import * as models from './models';
import { AuthService } from './services/auth.service';
import { Authenticator } from './services/authenticator';

// Public API of the `auth` module (owner P1, R01). Other modules may import ONLY
// from this file (enforced by the ESLint rule local/module-boundaries).
// Contract (module-contracts.md, decision 6): requireAuth, optionalAuth, requireRole(role). They put the
// Viewer in res.locals.viewer; services read the user only from there. authenticateToken(token) applies the
// same check outside HTTP (contract-change #98).

/** Created by register(): the other modules build their routers before it, so the middleware look it up. */
let authenticator: Authenticator | undefined;

function current(): Authenticator {
  if (!authenticator) throw new Error('The auth module is not registered yet (modules/registry.ts)');
  return authenticator;
}

/** Logged-in users only: 401 otherwise. Sets res.locals.viewer = { id, role }. */
export const requireAuth: RequestHandler = (req, res, next) => current().requireAuth(req, res, next);

/** Guests allowed: res.locals.viewer is null without a token; 401 if a token is sent but not valid. */
export const optionalAuth: RequestHandler = (req, res, next) => current().optionalAuth(req, res, next);

/**
 * The same check as requireAuth, for a token that does not come from an HTTP header (the Socket.IO handshake
 * of `notifications`, R06A). Resolves to the Viewer { id, role }; 401 UnauthorizedError INVALID_TOKEN if the
 * token is forged, expired or revoked (logout, password change, suspension). Contract-change #98.
 */
export const authenticateToken = (token: string): Promise<Viewer> => current().authenticateToken(token);

/** After requireAuth: 403 if the viewer does not have the role. Usage: requireAuth, requireRole('ADMIN'). */
export function requireRole(role: Viewer['role']): RequestHandler {
  return (req, res, next) => current().requireRole(role)(req, res, next);
}

/**
 * Builds the objects of the module and wires them together (Dependency Injection by hand): the service
 * receives the users functions, the bcrypt strategy and the token service; the token service receives the
 * server Clock and the secret from the configuration.
 */
function register(ctx: ModuleContext): void {
  const config = getConfig();
  const tokens = new TokenService(config.TOKEN_SECRET, config.TOKEN_EXPIRES_IN, ctx.clock);
  authenticator = new Authenticator(tokens, users);
  const service = new AuthService(users, new BcryptPasswordHasher(), tokens, users.NICKNAME_PATTERN, ctx.bus);
  ctx.router.use(createAuthRouter(new AuthController(service), createAuthRateLimits(), requireAuth));
}

export const definition: ModuleDefinition = { name: 'auth', register, models };
