import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth';
import { MapView, type MapMarker } from '../../shared/map';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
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
  imports: [DatePipe, RouterLink, PageHeader, ErrorBanner, LoadingSpinner, ConfirmDialog, MapView],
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
export class MissionDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(MissionsApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly confirm = viewChild.required<ConfirmDialog>('confirm');

  protected readonly mission = signal<MissionDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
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
  protected readonly statusLabel = statusLabel;
  protected readonly actionLabels = ACTION_LABELS;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.api.get(this.id()).subscribe({
      next: (m) => this.mission.set(m),
      error: () => this.loadError.set('This mission does not exist, or you cannot see it.'),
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
