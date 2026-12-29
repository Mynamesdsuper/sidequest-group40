import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NotificationBell } from '../../features/notifications/public-api';
import { ToastContainer } from '../../shared/ui/toast-container';
import { ToastService } from '../../shared/ui/toast.service';
import { AuthService } from '../auth';
import { NAV_LINKS, visibleLinks } from './nav-links';

/**
 * Application shell: top bar, side navigation (an off-canvas drawer below 48rem), content, footer, toasts.
 * The navigation follows the session: it reads AuthService and shows only the pages the visitor can open.
 * A route that shows a map sets `data: { showsMap: true }` and the footer adds the OpenStreetMap credit.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastContainer, NotificationBell],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: { '(document:keydown.escape)': 'closeNav()' },
})
export class Shell {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  protected readonly loggedIn = this.auth.isAuthenticated;
  protected readonly links = computed(() =>
    visibleLinks(NAV_LINKS, { authenticated: this.auth.isAuthenticated(), admin: this.auth.isAdmin() }),
  );
  protected readonly navOpen = signal(false);
  protected readonly showMapCredit = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentRouteShowsMap()),
    ),
    { initialValue: false },
  );

  protected toggleNav(): void {
    this.navOpen.update((open) => !open);
  }

  protected closeNav(): void {
    this.navOpen.set(false);
  }

  /** Same flow as the profile page: the local session is cleared even if the request fails. */
  protected logout(): void {
    this.closeNav();
    const leave = () => {
      this.toasts.success('You are logged out.');
      void this.router.navigateByUrl('/auth/login');
    };
    this.auth.logout().subscribe({ complete: leave, error: leave });
  }

  private currentRouteShowsMap(): boolean {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data['showsMap'] === true;
  }
}
