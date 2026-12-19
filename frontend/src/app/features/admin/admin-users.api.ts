import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl, type Page } from '../../core/api';

export type UserRole = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

/** A row of GET /users (backend `AdminUserDto`). */
export interface AdminUser {
  id: string;
  email: string;
  nickname: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  status: UserStatus;
  memberSince: string;
}

export interface UserQuery {
  q?: string;
  status?: UserStatus | '';
  page: number;
  pageSize: number;
}

/**
 * Admin calls of the `users` module (A-04). Errors (403, 404, 409 CANNOT_CHANGE_SELF) are shown as toasts by
 * the shared error interceptor, with the backend message.
 */
@Injectable({ providedIn: 'root' })
export class AdminUsersApi {
  private readonly http = inject(HttpClient);

  list(query: UserQuery): Observable<Page<AdminUser>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.q?.trim()) params = params.set('q', query.q.trim());
    if (query.status) params = params.set('status', query.status);
    return this.http.get<Page<AdminUser>>(apiUrl('users'), { params });
  }

  setStatus(id: string, status: UserStatus): Observable<AdminUser> {
    return this.http.patch<AdminUser>(apiUrl(`users/${id}/status`), { status });
  }

  setRole(id: string, role: UserRole): Observable<AdminUser> {
    return this.http.patch<AdminUser>(apiUrl(`users/${id}/role`), { role });
  }
}
