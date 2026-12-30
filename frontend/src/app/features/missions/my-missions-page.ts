import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { statusLabel } from './mission-status';
import { MissionsApi, type MissionSummary } from './missions.api';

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
    }
  `,
  styles: `
    .list {
      list-style: none;
      padding: 0;
      margin: 0;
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
  protected readonly statusLabel = statusLabel;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.api.mine().subscribe({
      next: (page) => this.missions.set(page.items),
      error: () => this.loadError.set('Your missions could not be loaded.'),
    });
  }
}
