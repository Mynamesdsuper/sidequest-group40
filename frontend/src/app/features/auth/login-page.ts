import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, fieldErrors, safeReturnUrl } from '../../core/auth';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { PageHeader } from '../../shared/ui/page-header';

/** Log in (R01). After login the user goes back to the page that asked for it (`?returnUrl=`), or home. */
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FormField, ErrorBanner],
  template: `
    <app-page-header title="Log in" subtitle="Welcome back to SideQuest." />
    <form class="card stack auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (error()) {
        <app-error-banner [message]="error()!" />
      }
      <app-form-field label="Email" fieldId="login-email">
        <input id="login-email" type="email" formControlName="email" autocomplete="email" required />
      </app-form-field>
      <app-form-field label="Password" fieldId="login-password">
        <input
          id="login-password"
          type="password"
          formControlName="password"
          autocomplete="current-password"
          required
        />
      </app-form-field>
      <button class="btn btn-primary" type="submit" [disabled]="form.invalid || busy()">
        {{ busy() ? 'Logging in…' : 'Log in' }}
      </button>
      <p class="text-muted">No account yet? <a routerLink="/auth/register">Sign up</a></p>
    </form>
  `,
  styles: `
    .auth-form {
      max-width: 26rem;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Query parameter, bound by withComponentInputBinding(). */
  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
      error: (err: unknown) => {
        // Wrong email, wrong password and suspended account give the same message (no enumeration).
        this.error.set(fieldErrors(err).message);
        this.busy.set(false);
      },
    });
  }
}
