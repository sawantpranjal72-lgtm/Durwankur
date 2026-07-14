import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { MATERIAL_IMPORTS } from '../../shared/material';

@Component({
  selector: 'app-password-recovery',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ...MATERIAL_IMPORTS],
  template: `
<div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;background:var(--c-ink-50);padding:32px 16px;">
  <div style="width:100%;max-width:460px;">
    <a routerLink="/" class="flex items-center mb-6" style="text-decoration:none;justify-content:center;">
      <img src="assets/durwankur-logo.jpg" alt="Durwankur Mobile Training Center" class="brand-logo-auth" style="max-width:260px;">
    </a>

    <div class="card-lifted" style="padding:34px 30px;border-radius:var(--r-xl);">
      <div style="margin-bottom:24px;">
        <h1 style="font-family:'Syne',sans-serif;font-size:1.45rem;font-weight:800;color:var(--c-ink-900);margin-bottom:6px;">{{ pageHeading }}</h1>
        <p class="text-sm text-muted">{{ pageSubtitle }}</p>
      </div>

      @if (!resetMode()) {
        <form [formGroup]="forgotForm" (ngSubmit)="sendResetLink()" style="display:flex;flex-direction:column;gap:16px;">
          <div class="field">
            <label class="label">Email address</label>
            <div class="input-icon-wrap">
              <span class="i">mail</span>
              <input class="input" type="email" formControlName="email" placeholder="you@example.com" autocomplete="email">
            </div>
          </div>
          <button class="btn btn-primary btn-lg w-full justify-center" type="submit" [disabled]="forgotForm.invalid || busy()">
            @if (busy()) { <div class="spinner white sm"></div> } @else { <span class="i sm">mark_email_read</span> }
            Send Reset Link
          </button>
        </form>
      } @else {
        <form [formGroup]="resetForm" (ngSubmit)="resetPassword()" style="display:flex;flex-direction:column;gap:16px;">
          <div class="field">
            <label class="label">New password</label>
            <div class="input-icon-wrap">
              <span class="i">lock</span>
              <input class="input" type="password" formControlName="newPassword" placeholder="Minimum 8 characters" autocomplete="new-password">
            </div>
          </div>
          <div class="field">
            <label class="label">Confirm password</label>
            <div class="input-icon-wrap">
              <span class="i">lock_reset</span>
              <input class="input" type="password" formControlName="confirmPassword" placeholder="Re-enter password" autocomplete="new-password">
            </div>
          </div>
          @if (passwordMismatch()) {
            <div class="text-xs text-error">Passwords do not match.</div>
          }
          <button class="btn btn-primary btn-lg w-full justify-center" type="submit" [disabled]="resetForm.invalid || passwordMismatch() || busy()">
            @if (busy()) { <div class="spinner white sm"></div> } @else { <span class="i sm">verified_user</span> }
            Update Password
          </button>
        </form>
      }

      <div class="text-center mt-5 text-sm text-muted">
        Remembered your password?
        <a routerLink="/login" style="color:var(--c-brand);font-weight:700;text-decoration:none;margin-left:4px;">Sign in</a>
      </div>
    </div>
  </div>
</div>
  `
})
export class PasswordRecoveryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);

  readonly busy = signal(false);
  readonly token  = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  readonly source = this.route.snapshot.queryParamMap.get('source') ?? '';

  readonly isVerifyFlow = () => this.source === 'verify';

  resetMode(): boolean {
    return !!this.token();
  }

  get pageHeading(): string {
    if (!this.resetMode()) return 'Reset password';
    return this.isVerifyFlow() ? 'Verify email & set password' : 'Create new password';
  }

  get pageSubtitle(): string {
    if (!this.resetMode()) return 'Enter your email and we will send a secure reset link.';
    return this.isVerifyFlow()
      ? 'Your email will be verified and your account activated once you set a password.'
      : 'Choose a secure password for your account.';
  }

  readonly forgotForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  readonly resetForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  passwordMismatch(): boolean {
    const value = this.resetForm.getRawValue();
    return !!value.confirmPassword && value.newPassword !== value.confirmPassword;
  }

  sendResetLink(): void {
    if (this.forgotForm.invalid) return;
    this.busy.set(true);
    this.auth.forgotPassword(this.forgotForm.controls.email.value).subscribe({
      next: () => {
        this.busy.set(false);
        this.snack.open('Reset link sent if the account exists', 'Close', { duration: 5000 });
        void this.router.navigateByUrl('/login');
      },
      error: e => {
        this.busy.set(false);
        this.snack.open(e?.error?.message || 'Could not send reset link', 'Close', { duration: 4000 });
      }
    });
  }

  resetPassword(): void {
    if (this.resetForm.invalid || this.passwordMismatch()) return;
    this.busy.set(true);
    this.auth.resetPassword(this.token(), this.resetForm.controls.newPassword.value).subscribe({
      next: () => {
        this.busy.set(false);
        const msg = this.isVerifyFlow()
          ? '✅ Email verified & password set! Please sign in.'
          : 'Password updated. Please sign in.';
        this.snack.open(msg, 'Close', { duration: 5000 });
        void this.router.navigateByUrl('/login');
      },
      error: e => {
        this.busy.set(false);
        this.snack.open(e?.error?.message || 'Could not reset password', 'Close', { duration: 4000 });
      }
    });
  }
}