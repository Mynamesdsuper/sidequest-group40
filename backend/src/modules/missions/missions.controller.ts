import type { Request, Response } from 'express';
import { AppError, UnauthorizedError } from '../../shared/errors';
import type { Viewer } from '../../shared/ports';
import { validated } from '../../shared/validation';
import type {
  AccessUserParams,
  CreateMissionBody,
  GrantAccessBody,
  MissionIdParams,
  SearchMissionsQuery,
  UpdateMissionBody,
} from './dto/mission.dto';
import type { MissionAccessService } from './services/mission-access.service';
import type { MissionService } from './services/mission.service';

// Controller of the `missions` module (MVC): reads the request already checked by validate() and the Viewer set
// by the auth middleware, calls the service, writes the response. No rules here.
export class MissionsController {
  constructor(
    private readonly service: MissionService,
    private readonly access: MissionAccessService,
  ) {}

  listCategories = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.listCategories());
  };

  /** GET /missions. Guests allowed for the search (R03); `mine=true` needs a token (contract-change #115). */
  search = async (_req: Request, res: Response): Promise<void> => {
    const query = validated<SearchMissionsQuery>(res, 'query');
    const viewer = (res.locals.viewer as Viewer | null) ?? null;
    if (!query.mine) throw new AppError(501, 'NOT_IMPLEMENTED', 'The public search arrives with R03');
    if (!viewer) throw new UnauthorizedError();
    res.json(await this.service.listMine(viewer, query.page, query.pageSize));
  };

  create = async (_req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.service.create(viewerOf(res), validated<CreateMissionBody>(res, 'body')));
  };

  /** Guests allowed (optionalAuth): res.locals.viewer may be null. */
  getDetail = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.getDetail(idOf(res), (res.locals.viewer as Viewer | null) ?? null));
  };

  update = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.update(viewerOf(res), idOf(res), validated<UpdateMissionBody>(res, 'body')));
  };

  remove = async (_req: Request, res: Response): Promise<void> => {
    await this.service.remove(viewerOf(res), idOf(res));
    res.status(204).end();
  };

  publish = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.publish(viewerOf(res), idOf(res)));
  };

  close = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.close(viewerOf(res), idOf(res)));
  };

  archive = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.archive(viewerOf(res), idOf(res)));
  };

  duplicate = async (_req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.service.duplicate(viewerOf(res), idOf(res)));
  };

  // --- Allow-list (R07) -------------------------------------------------------------------------------------

  listAccess = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.access.list(viewerOf(res), idOf(res)));
  };

  grantAccess = async (_req: Request, res: Response): Promise<void> => {
    const { nickname } = validated<GrantAccessBody>(res, 'body');
    res.status(201).json(await this.access.grantManual(viewerOf(res), idOf(res), nickname));
  };

  revokeAccess = async (_req: Request, res: Response): Promise<void> => {
    const { id, userId } = validated<AccessUserParams>(res, 'params');
    await this.access.revokeManual(viewerOf(res), id, userId);
    res.status(204).end();
  };
}

/** Behind requireAuth the viewer is always set. */
function viewerOf(res: Response): Viewer {
  return res.locals.viewer as Viewer;
}

function idOf(res: Response): string {
  return validated<MissionIdParams>(res, 'params').id;
}
