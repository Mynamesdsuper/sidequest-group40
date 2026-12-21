import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SKIP_ERROR_TOAST, apiUrl } from '../../core/api';

export type TeamRole = 'TEAM_ADMIN' | 'MEMBER';
export type TeamInvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED';

export interface UserSummary {
  id: string;
  nickname: string;
  avatarUrl: string | null;
}

/** GET /teams/{id} (backend `TeamDto`). */
export interface Team {
  id: string;
  name: string;
  createdAt: string;
  myRole: TeamRole;
  members: { userId: string; nickname: string; avatarUrl: string | null; role: TeamRole; joinedAt: string }[];
}

/** A row of GET /me/teams. */
export interface MyTeam {
  id: string;
  name: string;
  role: TeamRole;
  memberCount: number;
}

export interface TeamInvitation {
  id: string;
  status: TeamInvitationStatus;
  createdAt: string;
  respondedAt: string | null;
  team: { id: string; name: string };
  inviter: UserSummary | null;
  invitee: UserSummary | null;
}

/** REST calls of the teams pages (module `teams` of the backend, R10). */
@Injectable({ providedIn: 'root' })
export class TeamsApi {
  private readonly http = inject(HttpClient);

  myTeams(): Observable<MyTeam[]> {
    return this.http.get<MyTeam[]>(apiUrl('me/teams'));
  }

  /** The id comes from the URL; the page shows "not found" by itself, so no toast. */
  get(id: string): Observable<Team> {
    return this.http.get<Team>(apiUrl(`teams/${encodeURIComponent(id)}`), { context: quiet() });
  }

  /** Errors are shown by the form, so no toast (also for the other form calls). */
  create(name: string): Observable<Team> {
    return this.http.post<Team>(apiUrl('teams'), { name }, { context: quiet() });
  }

  rename(id: string, name: string): Observable<Team> {
    return this.http.patch<Team>(apiUrl(`teams/${id}`), { name }, { context: quiet() });
  }

  invite(id: string, nickname: string): Observable<TeamInvitation> {
    return this.http.post<TeamInvitation>(
      apiUrl(`teams/${id}/invitations`),
      { nickname },
      { context: quiet() },
    );
  }

  teamInvitations(id: string, status?: TeamInvitationStatus): Observable<TeamInvitation[]> {
    return this.http.get<TeamInvitation[]>(apiUrl(`teams/${id}/invitations`), {
      params: statusParam(status),
    });
  }

  myInvitations(status?: TeamInvitationStatus): Observable<TeamInvitation[]> {
    return this.http.get<TeamInvitation[]>(apiUrl('me/team-invitations'), { params: statusParam(status) });
  }

  accept(invitationId: string): Observable<TeamInvitation> {
    return this.http.post<TeamInvitation>(apiUrl(`team-invitations/${invitationId}/accept`), {});
  }

  decline(invitationId: string): Observable<TeamInvitation> {
    return this.http.post<TeamInvitation>(apiUrl(`team-invitations/${invitationId}/decline`), {});
  }

  revoke(invitationId: string): Observable<TeamInvitation> {
    return this.http.post<TeamInvitation>(apiUrl(`team-invitations/${invitationId}/revoke`), {});
  }

  leave(id: string): Observable<void> {
    return this.http.post<void>(apiUrl(`teams/${id}/leave`), {});
  }

  removeMember(id: string, userId: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`teams/${id}/members/${userId}`));
  }

  transferAdmin(id: string, userId: string): Observable<{ userId: string }> {
    return this.http.post<{ userId: string }>(apiUrl(`teams/${id}/transfer-admin`), { userId });
  }
}

function quiet(): HttpContext {
  return new HttpContext().set(SKIP_ERROR_TOAST, true);
}

function statusParam(status?: TeamInvitationStatus): HttpParams {
  return status ? new HttpParams().set('status', status) : new HttpParams();
}
