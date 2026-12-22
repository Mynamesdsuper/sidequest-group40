import type { Request, Response } from 'express';
import type { Viewer } from '../../shared/ports';
import { validated } from '../../shared/validation';
import type {
  IdParams,
  InvitationStatusQuery,
  InviteBody,
  MemberParams,
  TeamNameBody,
  TransferAdminBody,
} from './dto/team.dto';
import type { TeamInvitationService } from './services/team-invitation.service';
import type { TeamService } from './services/team.service';

// Controller of the `teams` module (MVC): reads the request already checked by validate() and the Viewer set by
// requireAuth, calls the service, writes the response. No rules here.
export class TeamsController {
  constructor(
    private readonly teams: TeamService,
    private readonly invitations: TeamInvitationService,
  ) {}

  create = async (_req: Request, res: Response): Promise<void> => {
    const { name } = validated<TeamNameBody>(res, 'body');
    res.status(201).json(await this.teams.create(viewerOf(res), name));
  };

  listMine = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.teams.listMine(viewerOf(res)));
  };

  get = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.teams.get(viewerOf(res), idOf(res)));
  };

  rename = async (_req: Request, res: Response): Promise<void> => {
    const { name } = validated<TeamNameBody>(res, 'body');
    res.json(await this.teams.rename(viewerOf(res), idOf(res), name));
  };

  leave = async (_req: Request, res: Response): Promise<void> => {
    await this.teams.leave(viewerOf(res), idOf(res));
    res.status(204).end();
  };

  removeMember = async (_req: Request, res: Response): Promise<void> => {
    const { id, userId } = validated<MemberParams>(res, 'params');
    await this.teams.removeMember(viewerOf(res), id, userId);
    res.status(204).end();
  };

  transferAdmin = async (_req: Request, res: Response): Promise<void> => {
    const { userId } = validated<TransferAdminBody>(res, 'body');
    res.json(await this.teams.transferAdmin(viewerOf(res), idOf(res), userId));
  };

  invite = async (_req: Request, res: Response): Promise<void> => {
    const { nickname } = validated<InviteBody>(res, 'body');
    res.status(201).json(await this.invitations.invite(viewerOf(res), idOf(res), nickname));
  };

  listTeamInvitations = async (_req: Request, res: Response): Promise<void> => {
    const { status } = validated<InvitationStatusQuery>(res, 'query');
    res.json(await this.invitations.listForTeam(viewerOf(res), idOf(res), status));
  };

  listMyInvitations = async (_req: Request, res: Response): Promise<void> => {
    const { status } = validated<InvitationStatusQuery>(res, 'query');
    res.json(await this.invitations.listMine(viewerOf(res), status));
  };

  accept = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.invitations.accept(viewerOf(res), idOf(res)));
  };

  decline = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.invitations.decline(viewerOf(res), idOf(res)));
  };

  revoke = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.invitations.revoke(viewerOf(res), idOf(res)));
  };
}

/** Behind requireAuth the viewer is always set. */
function viewerOf(res: Response): Viewer {
  return res.locals.viewer as Viewer;
}

function idOf(res: Response): string {
  return validated<IdParams>(res, 'params').id;
}
