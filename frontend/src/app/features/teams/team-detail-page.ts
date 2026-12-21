import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import type { Observable } from 'rxjs';
import { AuthService, fieldErrors } from '../../core/auth';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import { TeamsApi, type Team, type TeamInvitation } from './teams.api';

type Member = Team['members'][number];

const INVITE_ERRORS: Record<string, string> = {
  NOT_FOUND: 'No user with this nickname.',
  ALREADY_MEMBER: 'This user is already in the team.',
  INVITATION_PENDING: 'This user already has a pending invitation.',
  TEAM_FULL: 'The team is full (6 members).',
};

/**
 * R10: one team. Everybody sees the members and can leave; the team admin also renames the team, invites by
 * nickname, revokes pending invitations, removes members and hands over the admin role.
 */
@Component({
  selector: 'app-team-detail-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    PageHeader,
    FormField,
    ErrorBanner,
    LoadingSpinner,
    ConfirmDialog,
  ],
  templateUrl: './team-detail-page.html',
  styles: `
    .layout {
      display: grid;
      gap: var(--space-5);
      max-width: 48rem;
    }
    .list {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }
  `,
})
export class TeamDetailPage implements OnInit {
  /** Route parameter (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly api = inject(TeamsApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly team = signal<Team | null>(null);
  protected readonly pending = signal<TeamInvitation[]>([]);
  protected readonly notFound = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly isAdmin = computed(() => this.team()?.myRole === 'TEAM_ADMIN');
  protected readonly me = computed(() => this.auth.currentUser()?.id);
  protected readonly full = computed(() => (this.team()?.members.length ?? 0) >= 6);

  protected readonly inviteForm = this.fb.group({
    nickname: ['', [Validators.required, Validators.maxLength(30)]],
  });
  protected readonly inviteError = signal<string | null>(null);
  protected readonly renameForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
  });
  protected readonly renameError = signal<string | null>(null);

  protected readonly leaveDialog = viewChild.required<ConfirmDialog>('leaveDialog');
  protected readonly removeDialog = viewChild.required<ConfirmDialog>('removeDialog');
  protected readonly transferDialog = viewChild.required<ConfirmDialog>('transferDialog');
  protected readonly target = signal<Member | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.notFound.set(false);
    this.api.get(this.id()).subscribe({
      next: (team) => {
        this.team.set(team);
        this.renameForm.reset({ name: team.name });
        if (team.myRole === 'TEAM_ADMIN') {
          this.api.teamInvitations(team.id, 'PENDING').subscribe({
            next: (list) => this.pending.set(list),
            error: () => this.pending.set([]),
          });
        }
      },
      error: (err: unknown) => {
        const errors = fieldErrors(err);
        if (errors.code === 'NOT_FOUND' || errors.code === 'VALIDATION_ERROR') this.notFound.set(true);
        else this.loadError.set(errors.message);
      },
    });
  }

  protected invite(): void {
    this.inviteForm.markAllAsTouched();
    const team = this.team();
    if (!team || this.inviteForm.invalid || this.busy()) return;
    const nickname = this.inviteForm.getRawValue().nickname.trim();
    this.run(this.api.invite(team.id, nickname), {
      done: () => {
        this.toasts.success(`${nickname} has been invited.`);
        this.inviteForm.reset();
      },
      failed: (code, message) => this.inviteError.set(INVITE_ERRORS[code ?? ''] ?? message),
    });
  }

  protected rename(): void {
    this.renameForm.markAllAsTouched();
    const team = this.team();
    if (!team || this.renameForm.invalid || this.busy()) return;
    this.run(this.api.rename(team.id, this.renameForm.getRawValue().name), {
      done: () => this.toasts.success('Team renamed.'),
      failed: (code, message) =>
        this.renameError.set(code === 'TEAM_NAME_TAKEN' ? 'This name is already taken.' : message),
    });
  }

  protected revoke(invitation: TeamInvitation): void {
    this.run(this.api.revoke(invitation.id), {
      done: () => this.toasts.success(`Invitation to ${invitation.invitee?.nickname ?? 'the user'} revoked.`),
    });
  }

  protected async leave(): Promise<void> {
    const team = this.team();
    if (!team || !(await this.leaveDialog().ask())) return;
    this.api.leave(team.id).subscribe({
      next: () => {
        this.toasts.success(`You left "${team.name}".`);
        void this.router.navigateByUrl('/teams');
      },
      // The error interceptor shows the message (for example ADMIN_MUST_TRANSFER).
      error: () => undefined,
    });
  }

  protected async remove(member: Member): Promise<void> {
    const team = this.team();
    this.target.set(member);
    if (!team || !(await this.removeDialog().ask())) return;
    this.run(this.api.removeMember(team.id, member.userId), {
      done: () => this.toasts.success(`${member.nickname} was removed from the team.`),
    });
  }

  protected async makeAdmin(member: Member): Promise<void> {
    const team = this.team();
    this.target.set(member);
    if (!team || !(await this.transferDialog().ask())) return;
    this.run(this.api.transferAdmin(team.id, member.userId), {
      done: () => this.toasts.success(`${member.nickname} is now the team admin.`),
    });
  }

  protected inviteFieldError(): string | null {
    if (this.inviteError()) return this.inviteError();
    const c = this.inviteForm.controls.nickname;
    return c.invalid && c.touched ? 'Enter a nickname.' : null;
  }

  protected renameFieldError(): string | null {
    if (this.renameError()) return this.renameError();
    const c = this.renameForm.controls.name;
    return c.invalid && c.touched ? 'Use 3 to 30 characters.' : null;
  }

  /** Runs one admin action, then reloads the team; form errors go to `failed`, the others to a toast. */
  private run<T>(
    call: Observable<T>,
    handlers: { done: () => void; failed?: (code: string | null, message: string) => void },
  ): void {
    this.busy.set(true);
    this.inviteError.set(null);
    this.renameError.set(null);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        handlers.done();
        this.load();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        const errors = fieldErrors(err);
        if (handlers.failed)
          handlers.failed(errors.code, errors.fields['name'] ?? errors.fields['nickname'] ?? errors.message);
        this.load();
      },
    });
  }
}
