import type { Request, Response } from 'express';
import type { Viewer } from '../../shared/ports';
import { validated } from '../../shared/validation';
import type { ChangePasswordBody, LoginBody, RegisterBody } from './dto/auth.dto';
import type { AuthService } from './services/auth.service';

// Controller of the `auth` module (MVC): reads the request already checked by validate(), calls the service,
// writes the response. No rules here. Errors thrown by the service reach the shared error handler (Express 5
// forwards rejected promises by itself).
export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = validated<RegisterBody>(res, 'body');
    res.status(201).json(await this.service.register(body));
  };

  login = async (_req: Request, res: Response): Promise<void> => {
    const body = validated<LoginBody>(res, 'body');
    res.status(200).json(await this.service.login(body));
  };

  /** Behind requireAuth, so res.locals.viewer is always set here. */
  logout = async (_req: Request, res: Response): Promise<void> => {
    await this.service.logout(res.locals.viewer as Viewer);
    res.status(204).end();
  };

  /** 204: the password is changed and every session (this one too) is logged out. */
  changePassword = async (_req: Request, res: Response): Promise<void> => {
    await this.service.changePassword(
      res.locals.viewer as Viewer,
      validated<ChangePasswordBody>(res, 'body'),
    );
    res.status(204).end();
  };
}
