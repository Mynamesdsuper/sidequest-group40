import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, fieldErrors } from '../../core/auth';
import type { Page } from '../../core/api';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import { AdminUsersApi, type AdminUser, type UserRole, type UserStatus } from './admin-users.api';

/** What the confirmation dialog is about to do. */
interface PendingAction {
  user: AdminUser;
  kind: 'status' | 'role';
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
}

/**
 * User management for admins (A-04): search, filter by status, suspend or reactivate, promote or demote.
 * The buttons are hidden on the admin's own row; the backend refuses it anyway (409 CANNOT_CHANGE_SELF).
 */
@Component({
  selector: 'app-admin-users-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeader,
    ConfirmDialog,
    EmptyState,
    ErrorBanner,
    LoadingSpinner,
  ],
  templateUrl: './admin-users-page.html',
  styles: `
    .filters {
      align-items: end;
    }
    .filters label {
      display: grid;
      gap: var(--space-1);
      font-weight: 600;
    }
    .table-wrap {
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: var(--space-2) var(--space-3);
      text-align: start;
      border-block-end: 1px solid var(--color-border);
      vertical-align: middle;
    }
    .badge {
      display: inline-block;
      padding: 0 var(--space-2);
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      font-size: 0.875em;
    }
    .badge.suspended {
      border-color: var(--color-danger);
      color: var(--color-danger);
    }
    .pager {
      justify-content: space-between;
      align-items: center;
    }
  `,
})
export class AdminUsersPage implements OnInit {
  static readonly PAGE_SIZE = 20;

  private readonly api = inject(AdminUsersApi);
  private readonly toasts = inject(ToastService);
  protected readonly me = inject(AuthService).currentUser;

  protected readonly filters = inject(NonNullableFormBuilder).group({
    q: [''],
    status: ['' as UserStatus | ''],
  });
  protected readonly result = signal<Page<AdminUser> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly lastPage = computed(() => {
    const r = this.result();
    return r ? Math.max(1, Math.ceil(r.total / r.pageSize)) : 1;
  });

  protected readonly pending = signal<PendingAction | null>(null);
  private readonly confirm = viewChild.required<ConfirmDialog>('confirm');

  ngOnInit(): void {
    this.load();
  }

  protected search(): void {
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.api.list({ q, status, page: this.page(), pageSize: AdminUsersPage.PAGE_SIZE }).subscribe({
      next: (r) => {
        this.result.set(r);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(fieldErrors(err).message);
        this.loading.set(false);
      },
    });
  }

  protected async toggleStatus(user: AdminUser): Promise<void> {
    const suspend = user.status === 'ACTIVE';
    const ok = await this.ask({
      user,
      kind: 'status',
      title: suspend ? `Suspend ${user.nickname}?` : `Reactivate ${user.nickname}?`,
      message: suspend
        ? 'They are logged out at once and cannot log in until an admin reactivates them.'
        : 'They will be able to log in again.',
      confirmLabel: suspend ? 'Suspend' : 'Reactivate',
      danger: suspend,
    });
    if (!ok) return;
    const status: UserStatus = suspend ? 'SUSPENDED' : 'ACTIVE';
    this.api.setStatus(user.id, status).subscribe((updated) => {
      this.replace(updated);
      this.toasts.success(suspend ? `${user.nickname} is suspended.` : `${user.nickname} is active again.`);
    });
  }

  protected async toggleRole(user: AdminUser): Promise<void> {
    const promote = user.role === 'USER';
    const ok = await this.ask({
      user,
      kind: 'role',
      title: promote ? `Make ${user.nickname} an admin?` : `Remove admin rights from ${user.nickname}?`,
      message: promote
        ? 'Admins can manage users and close or archive any mission.'
        : 'They keep their account and become a normal player.',
      confirmLabel: promote ? 'Make admin' : 'Remove admin',
      danger: !promote,
    });
    if (!ok) return;
    const role: UserRole = promote ? 'ADMIN' : 'USER';
    this.api.setRole(user.id, role).subscribe((updated) => {
      this.replace(updated);
      this.toasts.success(
        promote ? `${user.nickname} is now an admin.` : `${user.nickname} is now a player.`,
      );
    });
  }

  private ask(action: PendingAction): Promise<boolean> {
    this.pending.set(action);
    return this.confirm().ask();
  }

  /** The row changes in place; with a status filter the row may no longer match it, which is fine until reload. */
  private replace(updated: AdminUser): void {
    this.result.update((r) =>
      r ? { ...r, items: r.items.map((u) => (u.id === updated.id ? updated : u)) } : r,
    );
  }
}
