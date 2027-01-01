import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { Subscription } from 'rxjs';
import { AuthService } from '../../core/auth';
import { MapView, type MapMarker } from '../../shared/map';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import { MissionAccessPanel } from './mission-access-panel';
import { ACTION_LABELS, availableActions, statusLabel, type MissionAction } from './mission-status';
import { MissionsApi, type MissionDetail } from './missions.api';

interface Pending {
  action: MissionAction;
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
}

const CONFIRM: Record<Exclude<MissionAction, 'edit' | 'duplicate' | 'publish'>, Omit<Pending, 'action'>> = {
  close: {
    title: 'Close this mission?',
    message: 'Nobody can accept it any more. Players who already started can finish.',
    confirmLabel: 'Close mission',
    danger: true,
  },
  archive: {
    title: 'Archive this mission?',
    message: 'It disappears from explore and cannot be reopened. You can still duplicate it.',
    confirmLabel: 'Archive',
    danger: true,
  },
  delete: {
    title: 'Delete this draft?',
    message: 'The draft and its objectives are deleted for good.',
    confirmLabel: 'Delete',
    danger: true,
  },
};

/** A mission seen by its author or an admin (R02): details, objectives, map and the lifecycle actions (A-05). */
@Component({
  selector: 'app-mission-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    PageHeader,
    EmptyState,
    ErrorBanner,
    LoadingSpinner,
    ConfirmDialog,
    MapView,
    MissionAccessPanel,
  ],
  templateUrl: './mission-detail-page.html',
  styles: `
    .layout {
      display: grid;
      gap: var(--space-5);
      max-width: 56rem;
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
    }
    ol {
      display: grid;
      gap: var(--space-3);
      padding-inline-start: var(--space-5);
      margin: 0;
    }
    .description {
      white-space: pre-line;
    }
  `,
})
export class MissionDetailPage {
  readonly id = input.required<string>();

  private readonly api = inject(MissionsApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly confirm = viewChild.required<ConfirmDialog>('confirm');

  protected readonly mission = signal<MissionDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
  /** 404: the mission does not exist or the viewer may not see it (A-16); the page does not say which. */
  protected readonly notFound = signal(false);
  protected readonly busy = signal(false);
  protected readonly pending = signal<Pending | null>(null);

  protected readonly isOwner = computed(() => {
    const m = this.mission();
    const me = this.auth.currentUser();
    return !!m && !!me && (m.author?.id === me.id || me.role === 'ADMIN');
  });
  protected readonly isAuthor = computed(() => this.mission()?.author?.id === this.auth.currentUser()?.id);
  protected readonly actions = computed(() => {
    const m = this.mission();
    return m && this.isOwner() ? availableActions(m.status, this.isAuthor()) : [];
  });
  protected readonly markers = computed<MapMarker[]>(() => {
    const loc = this.mission()?.location;
    return loc
      ? [
          {
            lat: loc.lat,
            lng: loc.lng,
            label: loc.placeName ?? this.mission()!.title,
            approximate: loc.approximate,
          },
        ]
      : [];
  });
  /** The allow-list panel (R07): the author of a RESTRICTED mission only. */
  protected readonly showsAccess = computed(
    () => this.isAuthor() && this.mission()?.visibility === 'RESTRICTED',
  );
  protected readonly statusLabel = statusLabel;
  protected readonly actionLabels = ACTION_LABELS;

  constructor() {
    // Reload when the id changes: after Duplicate the router reuses this page for the new mission.
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  /** The request in flight: a new id cancels it, so a slow answer cannot show another mission (review of #116). */
  private request?: Subscription;

  protected load(id = this.id()): void {
    this.request?.unsubscribe();
    this.mission.set(null);
    this.loadError.set(null);
    this.notFound.set(false);
    this.request = this.api.get(id).subscribe({
      next: (m) => this.mission.set(m),
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 404) this.notFound.set(true);
        else this.loadError.set('The mission could not be loaded.');
      },
    });
  }

  protected async run(action: MissionAction): Promise<void> {
    const m = this.mission();
    if (!m || this.busy()) return;
    if (action === 'edit') {
      void this.router.navigate(['/missions', m.id, 'edit']);
      return;
    }
    if (action === 'close' || action === 'archive' || action === 'delete') {
      this.pending.set({ action, ...CONFIRM[action] });
      if (!(await this.confirm().ask())) return;
    }
    this.busy.set(true);
    if (action === 'delete') {
      this.api.remove(m.id).subscribe({
        next: () => {
          this.toasts.success('Draft deleted.');
          void this.router.navigate(['/missions']);
        },
        error: () => this.busy.set(false),
      });
      return;
    }
    this.api.act(m.id, action).subscribe({
      next: (result) => {
        this.busy.set(false);
        if (action === 'duplicate') {
          this.toasts.success('Copy created as a new draft.');
          void this.router.navigate(['/missions', result.id]);
        } else {
          this.mission.set(result);
          this.toasts.success(`Mission ${statusLabel(result.status).toLowerCase()}.`);
        }
      },
      error: () => this.busy.set(false), // the error interceptor shows the message (e.g. NO_OBJECTIVES)
    });
  }

  protected minutes(seconds: number): number {
    return Math.round(seconds / 60);
  }
}
