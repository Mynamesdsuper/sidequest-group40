import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SKIP_ERROR_TOAST, apiUrl, type Page } from '../../core/api';

// Types of the `missions` backend module (R02-BE): MissionDetailDto, MissionSummaryDto, CategoryDto.

export type MissionMode = 'ORDINARY' | 'SECRET_TIMED';
export type MissionStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
export type MissionVisibility = 'PUBLIC' | 'RESTRICTED';
export type ParticipationType = 'INDIVIDUAL' | 'TEAM';
export type VerificationType = 'SELF' | 'ANSWER' | 'TEXT_PROOF' | 'IMAGE_PROOF';

export interface Category {
  id: string;
  name: string;
}

export interface MissionLocation {
  lat: number;
  lng: number;
  placeName: string | null;
  /** Rounded position of a secret mission seen before acceptance (A-07). */
  approximate: boolean;
}

export interface Objective {
  id: string;
  position: number;
  title: string;
  description: string;
  verificationType: VerificationType;
  points: number;
}

export interface MissionSummary {
  id: string;
  title: string;
  teaser: string;
  category: Category;
  mode: MissionMode;
  status: MissionStatus;
  visibility: MissionVisibility;
  participationType: ParticipationType;
  timeLimitSec: number | null;
  objectiveCount: number;
  totalPoints: number;
  location: MissionLocation | null;
  author: { id: string; nickname: string; avatarUrl: string | null } | null;
  publishedAt: string | null;
}

export interface MissionDetail extends MissionSummary {
  /** SECRET_TIMED before acceptance: no description and no objectives (A-07). */
  preview: boolean;
  conditions: string | null;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
  maxParticipants: number | null;
  maxAttempts: number;
  description?: string;
  objectives?: Objective[];
  /** Only for the author and admins: sent back with every PATCH (A-06). */
  version?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ObjectiveInput {
  /** On edit: an ANSWER objective sent with its id and no answer keeps the answer it had. */
  id?: string;
  title: string;
  description: string;
  verificationType: VerificationType;
  answer?: string;
  points: number;
}

/** The body of POST /missions; on PATCH every field is optional, null clears it, and `version` is required. */
export interface MissionInput {
  title: string;
  teaser: string;
  description: string;
  categoryId: string;
  mode: MissionMode;
  timeLimitSec: number | null;
  location: { lat: number; lng: number; placeName?: string } | null;
  conditions: string | null;
  visibility: MissionVisibility;
  participationType: ParticipationType;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  minContributors: number | null;
  maxParticipants: number | null;
  maxAttempts: number;
  objectives: ObjectiveInput[];
}

/** One row of the allow-list of a RESTRICTED mission (R07). INVITE rows come from accepted invitations (R08). */
export interface AccessEntry {
  user: { id: string; nickname: string; avatarUrl: string | null };
  source: 'MANUAL' | 'INVITE';
  grantedAt: string;
}

/** REST calls of the mission pages (module `missions` of the backend, R02). */
@Injectable({ providedIn: 'root' })
export class MissionsApi {
  private readonly http = inject(HttpClient);

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(apiUrl('categories'));
  }

  /** GET /missions?mine=true: the caller's missions in every state (contract-change #115). */
  mine(page = 1, pageSize = 50): Observable<Page<MissionSummary>> {
    return this.http.get<Page<MissionSummary>>(apiUrl('missions'), {
      params: { mine: true, page, pageSize },
    });
  }

  /** The page shows "not found" by itself, so no toast. */
  get(id: string): Observable<MissionDetail> {
    return this.http.get<MissionDetail>(apiUrl(`missions/${encodeURIComponent(id)}`), { context: quiet() });
  }

  /** Errors are shown next to the fields by the form, so no toast. Null fields are left out on create. */
  create(input: MissionInput): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(apiUrl('missions'), withoutNulls(input), { context: quiet() });
  }

  update(id: string, input: MissionInput, version: number): Observable<MissionDetail> {
    return this.http.patch<MissionDetail>(
      apiUrl(`missions/${encodeURIComponent(id)}`),
      { ...input, version },
      { context: quiet() },
    );
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`missions/${encodeURIComponent(id)}`));
  }

  /** Lifecycle actions (A-05); duplicate answers with the new DRAFT. */
  act(id: string, action: 'publish' | 'close' | 'archive' | 'duplicate'): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(apiUrl(`missions/${encodeURIComponent(id)}/${action}`), {});
  }

  // --- Allow-list (R07), author only ---------------------------------------------------------------------

  access(id: string): Observable<AccessEntry[]> {
    return this.http.get<AccessEntry[]>(apiUrl(`missions/${encodeURIComponent(id)}/access`));
  }

  /** The panel shows the error next to the nickname field, so no toast. */
  grantAccess(id: string, nickname: string): Observable<AccessEntry> {
    return this.http.post<AccessEntry>(
      apiUrl(`missions/${encodeURIComponent(id)}/access`),
      { nickname },
      { context: quiet() },
    );
  }

  revokeAccess(id: string, userId: string): Observable<void> {
    return this.http.delete<void>(
      apiUrl(`missions/${encodeURIComponent(id)}/access/${encodeURIComponent(userId)}`),
    );
  }
}

function quiet(): HttpContext {
  return new HttpContext().set(SKIP_ERROR_TOAST, true);
}

/** POST does not accept null (the backend reads null as "missing" only on PATCH): drop the empty fields. */
export function withoutNulls<T extends object>(input: T): Partial<T> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== null)) as Partial<T>;
}
