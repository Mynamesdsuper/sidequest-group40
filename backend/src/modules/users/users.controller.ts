import type { Request, Response } from 'express';
import type { Viewer } from '../../shared/ports';
import { validated } from '../../shared/validation';
import type { ListUsersQuery, RoleBody, StatusBody, UpdateMeBody, UserIdParams } from './dto/user.dto';
import type { UserService } from './services/user.service';

// Controller of the `users` module (MVC): reads the request already checked by validate() and the Viewer set by
// the auth middleware, calls the service, writes the response. No rules here.
export class UsersController {
  constructor(private readonly service: UserService) {}

  getMe = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.getMe(viewerOf(res)));
  };

  updateMe = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.updateMe(viewerOf(res), validated<UpdateMeBody>(res, 'body')));
  };

  /** Guests allowed (optionalAuth): res.locals.viewer may be null. */
  getProfile = async (_req: Request, res: Response): Promise<void> => {
    const { id } = validated<UserIdParams>(res, 'params');
    res.json(await this.service.getProfile(id, (res.locals.viewer as Viewer | null) ?? null));
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.list(viewerOf(res), validated<ListUsersQuery>(res, 'query')));
  };

  setStatus = async (_req: Request, res: Response): Promise<void> => {
    const { id } = validated<UserIdParams>(res, 'params');
    const { status } = validated<StatusBody>(res, 'body');
    res.json(await this.service.setStatus(viewerOf(res), id, status));
  };

  setRole = async (_req: Request, res: Response): Promise<void> => {
    const { id } = validated<UserIdParams>(res, 'params');
    const { role } = validated<RoleBody>(res, 'body');
    res.json(await this.service.setRole(viewerOf(res), id, role));
  };
}

/** Behind requireAuth the viewer is always set. */
function viewerOf(res: Response): Viewer {
  return res.locals.viewer as Viewer;
}
