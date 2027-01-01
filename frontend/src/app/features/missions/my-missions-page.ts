import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { statusLabel } from './mission-status';
import { MissionsApi, type MissionSummary } from './missions.api';

const PAGE_SIZE = 24;

/** "My missions" (R02): every mission of the logged-in author, drafts included (GET /missions?mine=true). */
@Component({
  selector: 'app-my-missions-page',
  imports: [DatePipe, RouterLink, PageHeader, EmptyState, ErrorBanner, LoadingSpinner],
  template: `
    <app-page-header title="My missions" subtitle="Your drafts and your published missions.">
      <a class="btn btn-primary" routerLink="/missions/new">New mission</a>
    </app-page-header>

    @if (loadError()) {
      <app-error-banner [message]="loadError()!" [retryable]="true" (retry)="load()" />
    } @else if (!missions()) {
      <app-loading-spinner label="Loading your missions…" />
    } @else if (!missions()!.length) {
      <app-empty-state title="No missions yet" message="Create your first mission: it starts as a draft." />
    } @else {
      <ul class="grid-auto list" aria-label="My missions">
        @for (m of missions(); track m.id) {
          <li class="card stack">
            <div class="cluster">
              <span class="badge" [class.badge-success]="m.status === 'PUBLISHED'">{{
                statusLabel(m.status)
              }}</span>
              @if (m.mode === 'SECRET_TIMED') {
                <span class="badge badge-accent">Secret · timed</span>
              }
            </div>
            <h2 class="title">
              <a [routerLink]="['/missions', m.id]">{{ m.title }}</a>
            </h2>
            <p class="text-muted">{{ m.teaser }}</p>
            <p class="text-muted">
              {{ m.category.name }} · {{ m.objectiveCount }} objectives · {{ m.totalPoints }} points
              @if (m.publishedAt) {
                · published {{ m.publishedAt | date: 'mediumDate' }}
              }
            </p>
          </li>
        }
      </ul>
      @if (missions()!.length < total()) {
        <p class="more">
          <span class="text-muted">{{ missions()!.length }} of {{ total() }} missions shown.</span>
          <button type="button" class="btn" [disabled]="loadingMore()" (click)="loadMore()">Show more</button>
        </p>
      }
    }
  `,
  styles: `
    .list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .more {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
      margin-top: var(--space-4);
    }
    .title {
      font-size: 1.125rem;
      margin: 0;
    }
  `,
})
export class MyMissionsPage implements OnInit {
  private readonly api = inject(MissionsApi);

  protected readonly missions = signal<MissionSummary[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly total = signal(0);
  protected readonly loadingMore = signal(false);
  private page = 1;
  protected readonly statusLabel = statusLabel;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.page = 1;
    this.api.mine(this.page, PAGE_SIZE).subscribe({
      next: (page) => {
        this.missions.set(page.items);
        this.total.set(page.total);
      },
      error: () => this.loadError.set('Your missions could not be loaded.'),
    });
  }

  /** The next page, appended (review of #116: the list used to stop at the first 50 with no notice). */
  protected loadMore(): void {
    if (this.loadingMore()) return;
    this.loadingMore.set(true);
    this.api.mine(this.page + 1, PAGE_SIZE).subscribe({
      next: (page) => {
        this.page += 1;
        this.missions.update((list) => [...(list ?? []), ...page.items]);
        this.total.set(page.total);
        this.loadingMore.set(false);
      },
      error: () => this.loadingMore.set(false), // the error interceptor shows the message
    });
  }
}
