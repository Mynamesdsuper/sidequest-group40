import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, fieldErrors } from '../../core/auth';
import { ToastService } from '../../shared/ui/toast.service';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { PageHeader } from '../../shared/ui/page-header';

/** Same rules as the backend (U2, PasswordPolicy): checked here only to help, the backend decides. */
export const NICKNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;

/** Sign up (R01). The new account is logged in at once and lands on the profile page. */
@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FormField, ErrorBanner],
  template: `
    <app-page-header title="Sign up" subtitle="Create your SideQuest account." />
    <form class="card stack auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (error()) {
        <app-error-banner [message]="error()!" />
      }
      <app-form-field label="Email" fieldId="register-email" [error]="fieldError('email')">
        <input
          id="register-email"
          type="email"
          formControlName="email"
          autocomplete="email"
          aria-describedby="register-email-error"
          required
        />
      </app-form-field>
      <app-form-field
        label="Nickname"
        fieldId="register-nickname"
        hint="3–30 letters, digits or underscores. Others see this name."
        [error]="fieldError('nickname')"
      >
        <input
          id="register-nickname"
          formControlName="nickname"
          autocomplete="username"
          aria-describedby="register-nickname-hint register-nickname-error"
          required
        />
      </app-form-field>
      <app-form-field
        label="Password"
        fieldId="register-password"
        hint="At least 8 characters."
        [error]="fieldError('password')"
      >
        <input
          id="register-password"
          type="password"
          formControlName="password"
          autocomplete="new-password"
          aria-describedby="register-password-hint register-password-error"
          required
        />
      </app-form-field>
      <button class="btn btn-primary" type="submit" [disabled]="busy()">
        {{ busy() ? 'Creating the account…' : 'Sign up' }}
      </button>
      <p class="text-muted">Already registered? <a routerLink="/auth/login">Log in</a></p>
    </form>
  `,
  styles: `
    .auth-form {
      max-width: 26rem;
    }
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    nickname: ['', [Validators.required, Validators.pattern(NICKNAME_PATTERN)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Errors sent by the backend for one field (e.g. NICKNAME_TAKEN), shown under that field. */
  private readonly serverErrors = signal<Record<string, string>>({});
  private readonly submitted = signal(false);

  protected fieldError(name: 'email' | 'nickname' | 'password'): string | null {
    const server = this.serverErrors()[name];
    if (server) return server;
    const control = this.form.controls[name];
    if (!control.invalid || !(control.touched || this.submitted())) return null;
    if (control.hasError('required')) return 'Required.';
    switch (name) {
      case 'email':
        return 'Enter a valid email address.';
      case 'nickname':
        return 'Use 3–30 letters, digits or underscores.';
      default:
        return 'Use 8 to 72 characters.';
    }
  }

  protected submit(): void {
    this.submitted.set(true);
    this.serverErrors.set({});
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.auth.register(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.toasts.success(`Welcome, ${user.nickname}!`);
        void this.router.navigateByUrl('/profile');
      },
      error: (err: unknown) => {
        const errors = fieldErrors(err);
        if (errors.code === 'EMAIL_TAKEN') errors.fields['email'] = 'This email is already registered.';
        if (errors.code === 'NICKNAME_TAKEN') errors.fields['nickname'] = 'This nickname is already taken.';
        this.serverErrors.set(errors.fields);
        if (!Object.keys(errors.fields).length) this.error.set(errors.message);
        this.busy.set(false);
      },
    });
  }
}
