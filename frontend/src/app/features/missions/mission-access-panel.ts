import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField } from '../../shared/ui/form-field';
import { ToastService } from '../../shared/ui/toast.service';
import { MissionsApi, type AccessEntry } from './missions.api';

/** Why the server refused a grant, in words for the author (codes of POST /missions/{id}/access). */
export function grantErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'The access could not be granted.';
  const code = (err.error as { error?: { code?: string } } | null)?.error?.code;
  if (err.status === 404) return 'There is no user with this nickname.';
  if (code === 'ALREADY_GRANTED') return 'This user can already see the mission.';
  if (code === 'MISSION_NOT_RESTRICTED') return 'Only a restricted mission has a list of allowed users.';
  if (err.status === 400) return 'You are the author: you always see your mission.';
  return 'The access could not be granted.';
}

/** The toast after removing a MANUAL grant: true also when an INVITE grant of the same user remains (MA1). */
export function revokedMessage(nickname: string, before: AccessEntry[]): string {
  const invited = before.some((e) => e.user.nickname === nickname && e.source === 'INVITE');
  return invited
    ? `You removed ${nickname}. They can still see the mission through their invitation.`
    : `${nickname} can no longer see the mission.`;
}

/**
 * "Who can see it" (R07, A-16): the allow-list of a RESTRICTED mission, shown to its author only. MANUAL grants are
 * added by nickname and can be removed; INVITE grants come from accepted invitations (R08) and stay (MA1).
 */
@Component({
  selector: 'app-mission-access-panel',
  imports: [ReactiveFormsModule, FormField],
  template: `
    <section class="card stack" aria-labelledby="access-title" data-testid="access-panel">
      <h2 id="access-title">Who can see it</h2>
      <p class="text-muted">
        This mission is restricted: besides you and the admins, only these users can open it. Anyone else gets
        "not found".
      </p>

      @if (loadFailed()) {
        <p class="error" role="alert">
          The list could not be loaded.
          <button type="button" class="btn" (click)="reload()">Retry</button>
        </p>
      } @else if (entries() === null) {
        <p class="text-muted">Loading…</p>
      } @else if (!entries()!.length) {
        <p class="text-muted">Nobody yet.</p>
      } @else {
        <ul class="list" aria-label="Allowed users">
          @for (e of entries(); track e.user.id + e.source) {
            <li class="row">
              <span>
                <strong>{{ e.user.nickname }}</strong>
                <span class="badge">{{ e.source === 'MANUAL' ? 'Added by you' : 'Invitation' }}</span>
              </span>
              @if (e.source === 'MANUAL') {
                <button
                  type="button"
                  class="btn"
                  [disabled]="busy()"
                  [attr.aria-label]="'Remove ' + e.user.nickname"
                  (click)="remove(e)"
                >
                  Remove
                </button>
              }
            </li>
          }
        </ul>
      }

      <form class="add" [formGroup]="form" (ngSubmit)="add()">
        <app-form-field label="Nickname" fieldId="access-nickname" [error]="error()">
          <input id="access-nickname" formControlName="nickname" autocomplete="off" />
        </app-form-field>
        <button
          type="submit"
          class="btn btn-primary"
          [disabled]="busy() || form.invalid || entries() === null"
        >
          Add
        </button>
      </form>
    </section>
  `,
  styles: `
    .list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: var(--space-2);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
    }
    .row .badge {
      margin-inline-start: var(--space-2);
    }
    .error {
      color: var(--color-danger);
    }
    .add {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: var(--space-3);
    }
    .add app-form-field {
      flex: 1 1 14rem;
    }
  `,
})
export class MissionAccessPanel {
  readonly missionId = input.required<string>();

  private readonly api = inject(MissionsApi);
  private readonly toasts = inject(ToastService);

  protected readonly entries = signal<AccessEntry[] | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    nickname: ['', [Validators.required, Validators.maxLength(30)]],
  });

  constructor() {
    effect(() => {
      const id = this.missionId();
      untracked(() => this.load(id));
    });
  }

  private load(id: string): void {
    this.entries.set(null);
    this.loadFailed.set(false);
    this.api.access(id).subscribe({
      next: (list) => this.entries.set(list),
      error: () => this.loadFailed.set(true),
    });
  }

  protected reload(): void {
    this.load(this.missionId());
  }

  protected add(): void {
    const nickname = this.form.controls.nickname.value.trim();
    // Without the list loaded, adding would show only the new user as if alone (review of #116).
    if (!nickname || this.busy() || this.entries() === null) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.grantAccess(this.missionId(), nickname).subscribe({
      next: (entry) => {
        this.busy.set(false);
        this.entries.update((list) => [...(list ?? []), entry]);
        this.form.reset();
        this.toasts.success(`${entry.user.nickname} can now see the mission.`);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(grantErrorMessage(err));
      },
    });
  }

  protected remove(entry: AccessEntry): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.api.revokeAccess(this.missionId(), entry.user.id).subscribe({
      next: () => {
        this.busy.set(false);
        // MA1: an INVITE grant of the same user stays, so say only what changed and show the list of the server.
        this.toasts.success(revokedMessage(entry.user.nickname, this.entries() ?? []));
        this.reload();
      },
      error: () => this.busy.set(false), // the error interceptor shows the message
    });
  }
}
