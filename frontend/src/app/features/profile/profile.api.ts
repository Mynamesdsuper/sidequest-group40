import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SKIP_ERROR_TOAST, apiUrl } from '../../core/api';

/** GET/PATCH /me (backend `PrivateProfileDto`). */
export interface PrivateProfile {
  id: string;
  email: string;
  nickname: string;
  fullName: string | null;
  bio: string | null;
  city: string | null;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN';
  totalPoints: number;
  memberSince: string;
}

/** GET /users/{id} (backend `PublicProfileDto`, A-03): email and full name only for the user and admins. */
export interface PublicProfile {
  id: string;
  nickname: string;
  avatarUrl: string | null;
  bio: string | null;
  city: string | null;
  totalPoints: number;
  memberSince: string;
  email?: string;
  fullName?: string | null;
}

/** PATCH /me: only the fields sent change; "" clears an optional field. */
export interface ProfileChanges {
  nickname: string;
  fullName: string;
  bio: string;
  city: string;
  avatarUrl: string;
}

/** REST calls of the profile pages (module `users` of the backend, R01). */
@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly http = inject(HttpClient);

  getMe(): Observable<PrivateProfile> {
    return this.http.get<PrivateProfile>(apiUrl('me'));
  }

  /** Errors are shown next to the fields by the form, so no toast. */
  updateMe(changes: ProfileChanges): Observable<PrivateProfile> {
    return this.http.patch<PrivateProfile>(apiUrl('me'), changes, { context: formContext() });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(
      apiUrl('me/password'),
      { currentPassword, newPassword },
      { context: formContext() },
    );
  }

  /** The page shows "not found" by itself, so no toast. */
  getProfile(id: string): Observable<PublicProfile> {
    return this.http.get<PublicProfile>(apiUrl(`users/${encodeURIComponent(id)}`), {
      context: formContext(),
    });
  }
}

function formContext(): HttpContext {
  return new HttpContext().set(SKIP_ERROR_TOAST, true);
}
