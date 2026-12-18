import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, fieldErrors } from '../../core/auth';
import { NICKNAME_PATTERN } from '../auth/public-api';
import { ErrorBanner } from '../../shared/ui/error-banner';
import { FormField } from '../../shared/ui/form-field';
import { LoadingSpinner } from '../../shared/ui/loading-spinner';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toast.service';
import { ProfileApi, type PrivateProfile } from './profile.api';

type ProfileField = 'nickname' | 'fullName' | 'bio' | 'city' | 'avatarUrl';

/** The own profile (R01): see and edit it, change the password, log out. */
@Component({
  selector: 'app-my-profile-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeader, FormField, ErrorBanner, LoadingSpinner],
  templateUrl: './my-profile-page.html',
  styles: `
    .layout {
      display: grid;
      gap: var(--space-5);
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
    }
    .avatar {
      width: 4rem;
      height: 4rem;
      border-radius: 50%;
      object-fit: cover;
    }
  `,
})
export class MyProfilePage implements OnInit {
  private readonly api = inject(ProfileApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly profile = signal<PrivateProfile | null>(null);
  protected readonly loadError = signal<string | null>(null);

  protected readonly profileForm = this.fb.group({
    nickname: ['', [Validators.required, Validators.pattern(NICKNAME_PATTERN)]],
    fullName: ['', Validators.maxLength(100)],
    bio: ['', Validators.maxLength(500)],
    city: ['', Validators.maxLength(80)],
    avatarUrl: ['', [Validators.maxLength(500), Validators.pattern(/^(https?:\/\/\S+)?$/)]],
  });
  protected readonly savingProfile = signal(false);
  protected readonly profileErrors = signal<Record<string, string>>({});
  protected readonly profileError = signal<string | null>(null);

  protected readonly passwordForm = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly savingPassword = signal(false);
  protected readonly passwordErrors = signal<Record<string, string>>({});
  protected readonly passwordError = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.api.getMe().subscribe({
      next: (p) => this.show(p),
      error: (err: unknown) => this.loadError.set(fieldErrors(err).message),
    });
  }

  protected profileFieldError(name: ProfileField): string | null {
    const server = this.profileErrors()[name];
    if (server) return server;
    const control = this.profileForm.controls[name];
    if (!control.invalid || !control.touched) return null;
    if (control.hasError('required')) return 'Required.';
    if (name === 'nickname') return 'Use 3–30 letters, digits or underscores.';
    if (name === 'avatarUrl' && control.hasError('pattern'))
      return 'Use a link that starts with http:// or https://.';
    return 'Too long.';
  }

  protected saveProfile(): void {
    this.profileForm.markAllAsTouched();
    if (this.profileForm.invalid || this.savingProfile()) return;
    this.savingProfile.set(true);
    this.profileErrors.set({});
    this.profileError.set(null);
    this.api.updateMe(this.profileForm.getRawValue()).subscribe({
      next: (p) => {
        this.show(p);
        this.auth.updateCurrentUser({ nickname: p.nickname, avatarUrl: p.avatarUrl });
        this.toasts.success('Profile saved.');
        this.savingProfile.set(false);
      },
      error: (err: unknown) => {
        const errors = fieldErrors(err);
        if (errors.code === 'NICKNAME_TAKEN') errors.fields['nickname'] = 'This nickname is already taken.';
        this.profileErrors.set(errors.fields);
        if (!Object.keys(errors.fields).length) this.profileError.set(errors.message);
        this.savingProfile.set(false);
      },
    });
  }

  /** After a password change every session is logged out by the backend (A-02): log in again. */
  protected changePassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid || this.savingPassword()) return;
    this.savingPassword.set(true);
    this.passwordErrors.set({});
    this.passwordError.set(null);
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.api.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.auth.clear();
        this.toasts.success('Password changed. Log in again with the new password.');
        void this.router.navigateByUrl('/auth/login');
      },
      error: (err: unknown) => {
        const errors = fieldErrors(err);
        if (errors.code === 'INVALID_CREDENTIALS')
          errors.fields['currentPassword'] = 'The current password is not correct.';
        this.passwordErrors.set(errors.fields);
        if (!Object.keys(errors.fields).length) this.passwordError.set(errors.message);
        this.savingPassword.set(false);
      },
    });
  }

  protected passwordFieldError(name: 'currentPassword' | 'newPassword'): string | null {
    const server = this.passwordErrors()[name];
    if (server) return server;
    const control = this.passwordForm.controls[name];
    if (!control.invalid || !control.touched) return null;
    return control.hasError('required') ? 'Required.' : 'Use 8 to 72 characters.';
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      complete: () => this.leave(),
      error: () => this.leave(),
    });
  }

  private leave(): void {
    this.toasts.success('You are logged out.');
    void this.router.navigateByUrl('/auth/login');
  }

  private show(p: PrivateProfile): void {
    this.profile.set(p);
    this.profileForm.reset({
      nickname: p.nickname,
      fullName: p.fullName ?? '',
      bio: p.bio ?? '',
      city: p.city ?? '',
      avatarUrl: p.avatarUrl ?? '',
    });
  }
}
