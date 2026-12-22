import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldErrors } from '../../core/auth';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import { TeamsApi, type MyTeam, type TeamInvitation } from './teams.api';

/** R10: the caller's teams, the form to create one, and the team invitations received. */
@Component({
  selector: 'app-my-teams-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    PageHeader,
    FormField,
    ErrorBanner,
    LoadingSpinner,
    EmptyState,
  ],
  templateUrl: './my-teams-page.html',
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
export class MyTeamsPage implements OnInit {
  private readonly api = inject(TeamsApi);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly teams = signal<MyTeam[] | null>(null);
  protected readonly invitations = signal<TeamInvitation[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
  });
  protected readonly creating = signal(false);
  protected readonly nameError = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.api.myTeams().subscribe({
      next: (t) => this.teams.set(t),
      error: (err: unknown) => this.loadError.set(fieldErrors(err).message),
    });
    this.api.myInvitations('PENDING').subscribe({
      next: (i) => this.invitations.set(i),
      error: (err: unknown) => this.loadError.set(fieldErrors(err).message),
    });
  }

  protected nameFieldError(): string | null {
    if (this.nameError()) return this.nameError();
    const control = this.form.controls.name;
    if (!control.invalid || !control.touched) return null;
    return control.hasError('required') ? 'Required.' : 'Use 3 to 30 characters.';
  }

  protected create(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.creating()) return;
    this.creating.set(true);
    this.nameError.set(null);
    this.api.create(this.form.getRawValue().name).subscribe({
      next: (team) => {
        this.toasts.success(`Team "${team.name}" created.`);
        void this.router.navigate(['/teams', team.id]);
      },
      error: (err: unknown) => {
        const errors = fieldErrors(err);
        this.nameError.set(
          errors.code === 'TEAM_NAME_TAKEN'
            ? 'This name is already taken.'
            : (errors.fields['name'] ?? errors.message),
        );
        this.creating.set(false);
      },
    });
  }

  protected answer(invitation: TeamInvitation, accept: boolean): void {
    if (this.busy()) return;
    this.busy.set(invitation.id);
    const call = accept ? this.api.accept(invitation.id) : this.api.decline(invitation.id);
    call.subscribe({
      next: () => {
        this.busy.set(null);
        this.toasts.success(accept ? `You joined "${invitation.team.name}".` : 'Invitation declined.');
        if (accept) void this.router.navigate(['/teams', invitation.team.id]);
        else this.load();
      },
      // The error interceptor shows the message (for example TEAM_FULL); refresh the list.
      error: () => {
        this.busy.set(null);
        this.load();
      },
    });
  }
}
