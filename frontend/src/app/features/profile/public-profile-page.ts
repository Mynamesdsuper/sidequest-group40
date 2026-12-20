import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { fieldErrors } from '../../core/auth';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ProfileApi, type PublicProfile } from './profile.api';

/** Public profile of a user (A-03). Email and full name appear only when the backend sends them (self, admin). */
@Component({
  selector: 'app-public-profile-page',
  imports: [DatePipe, PageHeader, EmptyState, ErrorBanner, LoadingSpinner],
  template: `
    @if (notFound()) {
      <app-empty-state title="User not found" message="This user does not exist." />
    } @else if (error()) {
      <app-error-banner [message]="error()!" [retryable]="true" (retry)="load(id())" />
    } @else if (!profile()) {
      <app-loading-spinner label="Loading the profile…" />
    } @else {
      <app-page-header
        [title]="profile()!.nickname"
        [subtitle]="'Member since ' + (profile()!.memberSince | date: 'mediumDate')"
      />
      <section class="card stack profile">
        @if (profile()!.avatarUrl) {
          <img class="avatar" [src]="profile()!.avatarUrl" [alt]="'Avatar of ' + profile()!.nickname" />
        }
        <dl class="facts">
          <dt>Total points</dt>
          <dd>{{ profile()!.totalPoints }}</dd>
          <dt>City</dt>
          <dd>{{ profile()!.city || '—' }}</dd>
          <dt>Bio</dt>
          <dd>{{ profile()!.bio || '—' }}</dd>
          @if (profile()!.email) {
            <dt>Email</dt>
            <dd>{{ profile()!.email }}</dd>
            <dt>Full name</dt>
            <dd>{{ profile()!.fullName || '—' }}</dd>
          }
        </dl>
      </section>
    }
  `,
  styles: `
    .profile {
      max-width: 40rem;
    }
    .facts {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: var(--space-2) var(--space-4);
      margin: 0;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
      white-space: pre-line;
    }
    .avatar {
      width: 6rem;
      height: 6rem;
      border-radius: 50%;
      object-fit: cover;
    }
  `,
})
export class PublicProfilePage {
  private readonly api = inject(ProfileApi);

  /** Route parameter :id, bound by withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly profile = signal<PublicProfile | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => this.load(this.id()));
  }

  protected load(id: string): void {
    this.profile.set(null);
    this.notFound.set(false);
    this.error.set(null);
    this.api.getProfile(id).subscribe({
      next: (p) => this.profile.set(p),
      error: (err: unknown) => {
        // 404 for an unknown user, 400 for a malformed id: both are "not found" for the visitor.
        if (err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400))
          this.notFound.set(true);
        else this.error.set(fieldErrors(err).message);
      },
    });
  }
}
