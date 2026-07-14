import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserProfile } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
<div class="wrap" style="padding:40px 0 72px;">
  <h1 style="font-family:'Syne',sans-serif;font-size:1.8rem;font-weight:800;margin:0 0 28px;">My Profile</h1>

  <div style="display:grid;grid-template-columns:280px 1fr;gap:24px;align-items:start;" class="stack-mobile">

    <!-- Left: avatar card -->
    <div style="display:flex;flex-direction:column;gap:14px;">
      <div class="card-lifted" style="padding:28px;text-align:center;border-radius:var(--r-xl);">
        <div class="avatar xl" style="margin:0 auto 16px;">{{ initials() }}</div>
        <h3 style="font-weight:800;font-size:1rem;margin-bottom:4px;">{{ profile()?.fullName }}</h3>
        <div class="text-sm text-muted mb-3">{{ profile()?.email }}</div>
        <div class="flex gap-2 justify-center flex-wrap">
          <span class="badge badge-brand">{{ profile()?.role }}</span>
          <span class="badge" [class]="profile()?.status==='ACTIVE' ? 'badge-success' : 'badge-error'">{{ profile()?.status }}</span>
        </div>
      </div>

      <div class="card p-4" style="border-radius:var(--r-lg);">
        @for (item of metaItems(); track item.label) {
          <div class="flex items-center gap-3" style="padding:9px 0;border-bottom:1px solid var(--c-ink-50);">
            <span class="i xs" style="color:var(--c-ink-400);flex-shrink:0;">{{ item.icon }}</span>
            <div style="min-width:0;">
              <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--c-ink-400);">{{ item.label }}</div>
              <div style="font-size:.82rem;font-weight:600;color:var(--c-ink-700);" class="truncate">{{ item.value || '—' }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Security card -->
      <div class="card p-4" style="background:var(--c-ink-50);border-radius:var(--r-lg);">
        <h4 style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--c-ink-400);margin-bottom:12px;">Verification Status</h4>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <!-- Email -->
          <div class="flex items-center gap-2" style="flex-wrap:wrap;">
            <span class="i xs f" [style.color]="profile()?.emailVerified ? 'var(--c-success)' : 'var(--c-error)'">
              {{ profile()?.emailVerified ? 'verified' : 'cancel' }}
            </span>
            <span style="color:var(--c-ink-700);font-size:.85rem;flex:1;">Email <strong>{{ profile()?.emailVerified ? 'Verified' : 'Not Verified' }}</strong></span>
            @if (profile()?.emailVerified) {
              <span style="font-size:.7rem;background:#dcfce7;color:#16a34a;padding:2px 8px;border-radius:20px;font-weight:700;">✓ Verified</span>
            } @else {
              <button class="btn btn-xs" style="background:#fef08a;color:#854d0e;border:none;padding:3px 10px;border-radius:6px;font-size:.72rem;cursor:pointer;" (click)="resendVerificationEmail()" [disabled]="sendingVerificationEmail()">
                @if (sendingVerificationEmail()) { <div class="spinner sm"></div> } @else { Resend Link }
              </button>
            }
          </div>
          <!-- Phone -->
          <div class="flex items-center gap-2" style="flex-wrap:wrap;">
            <span class="i xs f" [style.color]="profile()?.phoneVerified ? 'var(--c-success)' : 'var(--c-error)'">
              {{ profile()?.phoneVerified ? 'verified' : 'cancel' }}
            </span>
            <span style="color:var(--c-ink-700);font-size:.85rem;flex:1;">Mobile <strong>{{ profile()?.phoneVerified ? 'Verified' : 'Not Verified' }}</strong></span>
            @if (profile()?.phoneVerified) {
              <span style="font-size:.7rem;background:#dcfce7;color:#16a34a;padding:2px 8px;border-radius:20px;font-weight:700;">✓ Verified</span>
            } @else {
              <button class="btn btn-xs" style="background:#e0f2fe;color:#0369a1;border:none;padding:3px 10px;border-radius:6px;font-size:.72rem;cursor:pointer;" (click)="openPhoneVerify()" [disabled]="!profile()?.phone">
                Verify Now
              </button>
            }
          </div>
          @if (!profile()?.emailVerified || !profile()?.phoneVerified) {
            <div style="margin-top:4px;padding:10px 12px;background:#fef9c3;border-radius:8px;font-size:.78rem;color:#92400e;line-height:1.5;">
              <strong>⚠ Action required</strong> — Orders and repair requests require a verified email address.
            </div>
          }
        </div>

        <!-- Phone OTP verify inline -->
        @if (phoneVerifyOpen()) {
          <div style="margin-top:14px;border:2px solid #6366f1;border-radius:12px;overflow:hidden;">
            <!-- Step header -->
            <div style="background:#6366f1;color:#fff;padding:10px 16px;font-size:.82rem;font-weight:700;letter-spacing:.02em;">
              📱 Mobile Number Verification
            </div>
            <div style="padding:16px;background:#fff;">

              @if (!phoneOtpSent()) {
                <!-- Step 1 -->
                <p style="font-size:.84rem;color:#334155;margin:0 0 14px;">
                  <strong>Step 1:</strong> We'll send a 6-digit OTP to
                  <strong style="color:#6366f1;">{{ profile()?.phone }}</strong>
                </p>
                <button class="btn btn-primary btn-sm" (click)="sendPhoneOtp()" [disabled]="sendingPhoneOtp()">
                  @if (sendingPhoneOtp()) { <div class="spinner white sm"></div> &nbsp;Sending… } @else { 📤 Send OTP }
                </button>

              } @else {
                <!-- Step 2 -->
                <p style="font-size:.84rem;color:#334155;margin:0 0 4px;">
                  <strong>Step 2:</strong> Enter the OTP sent to
                  <strong style="color:#6366f1;">{{ profile()?.phone }}</strong>
                </p>
                <p style="font-size:.75rem;color:#64748b;margin:0 0 14px;">Didn't receive it?
                  <button class="btn btn-ghost btn-xs" style="font-size:.75rem;padding:2px 6px;" (click)="sendPhoneOtp()" [disabled]="sendingPhoneOtp()">Resend</button>
                </p>

                <!-- OTP boxes -->
                <div style="display:flex;flex-direction:column;gap:12px;">
                  <div>
                    <label style="font-size:.78rem;font-weight:600;color:#475569;display:block;margin-bottom:6px;">Enter OTP ↓</label>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                      <input #otpInput
                        class="input"
                        [(ngModel)]="phoneOtpInput"
                        placeholder="Enter 6-digit OTP"
                        maxlength="6"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        autocomplete="one-time-code"
                        style="width:180px;font-size:1.2rem;font-weight:700;letter-spacing:.2em;text-align:center;border:2px solid #6366f1;"
                        (keyup.enter)="confirmPhoneOtp()">
                      <button class="btn btn-primary" (click)="confirmPhoneOtp()"
                        [disabled]="phoneOtpInput.length < 4 || verifyingPhoneOtp()"
                        style="padding:10px 20px;">
                        @if (verifyingPhoneOtp()) { <div class="spinner white sm"></div> } @else { ✓ Verify }
                      </button>
                    </div>
                    <p style="font-size:.72rem;color:#94a3b8;margin-top:6px;">Check your SMS messages for the code</p>
                  </div>
                </div>
              }

              <button class="btn btn-ghost btn-xs" style="margin-top:14px;color:#94a3b8;" (click)="closePhoneVerify()">Cancel</button>
            </div>
          </div>
        }

        <div style="margin-top:14px;">
          <div class="flex items-center gap-2 text-sm">
            <span class="i xs f" [style.color]="profile()?.twoFactorEnabled ? 'var(--c-success)' : 'var(--c-ink-300)'">
              {{ profile()?.twoFactorEnabled ? 'check_circle' : 'radio_button_unchecked' }}
            </span>
            <span style="color:var(--c-ink-600);">2FA {{ profile()?.twoFactorEnabled ? 'Enabled' : 'Disabled' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: forms -->
    <div style="display:flex;flex-direction:column;gap:16px;">
      <!-- Personal info -->
      <div class="card-lifted" style="padding:28px;border-radius:var(--r-xl);">
        <h2 style="font-family:'Syne',sans-serif;font-size:1.1rem;font-weight:800;margin-bottom:20px;display:flex;align-items:center;gap:8px;">
          <span class="i sm" style="color:var(--c-brand);">edit</span> Personal Information
        </h2>
        <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;" class="stack-mobile">
            <div class="field">
              <label class="label">Full Name <span style="color:var(--c-error);">*</span></label>
              <input class="input" formControlName="fullName">
            </div>
            <div class="field">
              <label class="label">Phone</label>
              <input class="input" type="tel" formControlName="phone" placeholder="+91 99999 99999">
            </div>
          </div>
          <div class="field">
            <label class="label">Street Address</label>
            <input class="input" formControlName="address" placeholder="House no., street, area">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 120px;gap:14px;" class="stack-mobile">
            <div class="field"><label class="label">City</label><input class="input" formControlName="city"></div>
            <div class="field"><label class="label">State</label><input class="input" formControlName="state"></div>
            <div class="field"><label class="label">PIN Code</label><input class="input" formControlName="pincode" maxlength="6"></div>
          </div>
          <div class="flex justify-end">
            <button class="btn btn-primary" type="submit" [disabled]="profileForm.invalid || saving()">
              @if (saving()) { <div class="spinner white sm"></div> } @else { <span class="i sm">save</span> }
              Save Changes
            </button>
          </div>
        </form>
      </div>

      <!-- Change password -->
      <div class="card-lifted" style="padding:28px;border-radius:var(--r-xl);">
        <h2 style="font-family:'Syne',sans-serif;font-size:1.1rem;font-weight:800;margin-bottom:20px;display:flex;align-items:center;gap:8px;">
          <span class="i sm" style="color:var(--c-brand);">lock_reset</span> Change Password
        </h2>
        <form [formGroup]="pwForm" (ngSubmit)="changePassword()" style="display:flex;flex-direction:column;gap:14px;">
          <div class="field">
            <label class="label">Current Password <span style="color:var(--c-error);">*</span></label>
            <input class="input" type="password" formControlName="currentPassword" autocomplete="current-password">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;" class="stack-mobile">
            <div class="field">
              <label class="label">New Password <span style="color:var(--c-error);">*</span></label>
              <input class="input" type="password" formControlName="newPassword" autocomplete="new-password">
              <span class="field-hint">Minimum 8 characters</span>
            </div>
            <div class="field">
              <label class="label">Confirm Password <span style="color:var(--c-error);">*</span></label>
              <input class="input" type="password" formControlName="confirmPassword" autocomplete="new-password">
            </div>
          </div>
          @if (pwForm.errors?.['mismatch'] && pwForm.dirty) {
            <div class="field-error"><span class="i xs">error</span> Passwords do not match</div>
          }
          <div class="flex justify-end">
            <button class="btn btn-primary" type="submit" [disabled]="pwForm.invalid || changingPw()">
              @if (changingPw()) { <div class="spinner white sm"></div> } @else { <span class="i sm">lock_reset</span> }
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</div>
  `
})
export class ProfileComponent implements OnInit {
  private fb       = inject(FormBuilder);
  private platform = inject(PlatformService);
  private snack    = inject(MatSnackBar);

  readonly profile    = signal<UserProfile|null>(null);
  readonly saving     = signal(false);

  // ── Phone verification ──────────────────────────────────────
  readonly phoneVerifyOpen         = signal(false);
  readonly phoneOtpSent            = signal(false);
  readonly sendingPhoneOtp         = signal(false);
  readonly verifyingPhoneOtp       = signal(false);
  readonly sendingVerificationEmail = signal(false);
  phoneOtpInput = '';
  readonly changingPw = signal(false);

  readonly initials   = computed(() => (this.profile()?.fullName||'U').split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2));
  readonly metaItems  = computed(() => [
    { icon:'mail',        label:'Email',   value: this.profile()?.email },
    { icon:'phone',       label:'Phone',   value: this.profile()?.phone },
    { icon:'location_on', label:'City',    value: this.profile()?.city },
    { icon:'pin_drop',    label:'PIN',     value: this.profile()?.pincode },
  ]);

  readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phone: [''], address: [''], city: [''], state: [''], pincode: [''],
  });

  readonly pwForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword:     ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: g => g.get('newPassword')!.value === g.get('confirmPassword')!.value ? null : { mismatch: true } });

  ngOnInit(): void {
    this.platform.myProfile().subscribe(p => {
      this.profile.set(p);
      this.profileForm.patchValue({ fullName: p.fullName, phone: p.phone||'', address: p.address||'', city: p.city||'', state: p.state||'', pincode: p.pincode||'' });
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.saving.set(true);
    this.platform.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: p => { this.profile.set(p); this.saving.set(false); this.snack.open('Profile updated!', 'Close', { duration: 3000 }); },
      error: e => { this.saving.set(false); this.snack.open(e?.error?.message||'Update failed', 'Close', { duration: 3000 }); },
    });
  }

  changePassword(): void {
    if (this.pwForm.invalid) return;
    this.changingPw.set(true);
    const { currentPassword, newPassword } = this.pwForm.getRawValue();
    this.platform.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => { this.changingPw.set(false); this.pwForm.reset(); this.snack.open('Password changed!', 'Close', { duration: 3000 }); },
      error: e => { this.changingPw.set(false); this.snack.open(e?.error?.message||'Failed', 'Close', { duration: 3000 }); },
    });
  }

  openPhoneVerify(): void { this.phoneVerifyOpen.set(true); this.phoneOtpSent.set(false); this.phoneOtpInput = ''; }
  closePhoneVerify(): void { this.phoneVerifyOpen.set(false); this.phoneOtpSent.set(false); this.phoneOtpInput = ''; }

  sendPhoneOtp(): void {
    this.sendingPhoneOtp.set(true);
    this.platform.sendPhoneVerificationOtp().subscribe({
      next: () => {
        this.sendingPhoneOtp.set(false);
        this.phoneOtpSent.set(true);
        this.snack.open('OTP sent to ' + (this.profile()?.phone || 'your phone') + '!', '', { duration: 3500 });
        // Auto-focus the OTP input after the DOM updates
        setTimeout(() => {
          const el = document.querySelector<HTMLInputElement>('input[autocomplete="one-time-code"]');
          if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        }, 100);
      },
      error: e => { this.sendingPhoneOtp.set(false); this.snack.open(e?.error?.message || 'Could not send OTP', 'Close', { duration: 4000 }); },
    });
  }

  confirmPhoneOtp(): void {
    if (!this.phoneOtpInput) return;
    this.verifyingPhoneOtp.set(true);
    this.platform.verifyPhone(this.phoneOtpInput).subscribe({
      next: p => {
        this.verifyingPhoneOtp.set(false);
        this.profile.set(p);
        this.closePhoneVerify();
        this.snack.open('📱 Mobile number verified!', 'Close', { duration: 4000 });
      },
      error: e => { this.verifyingPhoneOtp.set(false); this.snack.open(e?.error?.message || 'Invalid OTP', 'Close', { duration: 4000 }); },
    });
  }

  resendVerificationEmail(): void {
    this.sendingVerificationEmail.set(true);
    // Reuse the forgot-password flow to send a new verify+set-password link
    this.platform.resendVerificationEmail(this.profile()!.email).subscribe({
      next: () => { this.sendingVerificationEmail.set(false); this.snack.open('Verification email sent! Check your inbox.', 'Close', { duration: 5000 }); },
      error: e => { this.sendingVerificationEmail.set(false); this.snack.open(e?.error?.message || 'Could not resend email', 'Close', { duration: 4000 }); },
    });
  }
}