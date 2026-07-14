import { CommonModule } from '@angular/common';
import { Component, inject, signal, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { MATERIAL_IMPORTS } from '../../shared/material';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, ...MATERIAL_IMPORTS],
  styles: [`
    :host { display:block; }
    .auth-page { min-height:100dvh; display:grid; grid-template-columns:1fr 1fr; }
    @media(max-width:768px){ .auth-page{ grid-template-columns:1fr; } .auth-left{ display:none!important; } }

    .auth-left {
      background: linear-gradient(145deg,#0a1628,#0d2045,#0f3060);
      padding: 48px 44px; display:flex; flex-direction:column; justify-content:space-between;
      position:relative; overflow:hidden;
    }
    .auth-left::before { content:''; position:absolute; top:-100px; right:-100px; width:500px; height:500px; border-radius:50%; background:radial-gradient(circle,rgba(24,106,220,.2),transparent 70%); }
    .auth-left::after  { content:''; position:absolute; bottom:-80px; left:-80px; width:350px; height:350px; border-radius:50%; background:radial-gradient(circle,rgba(124,58,237,.15),transparent 70%); }
    .auth-big-title { font-family:'Syne',sans-serif; font-size:2.4rem; font-weight:900; color:#fff; line-height:1.1; margin:24px 0 14px; }
    .auth-big-title span { background:linear-gradient(90deg,#60a5fa,#a78bfa); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }

    .perk-item { display:flex; align-items:flex-start; gap:10px; padding:10px 0; border-bottom:1px solid rgba(255,255,255,.07); }
    .perk-item:last-child { border:none; }
    .perk-check { width:22px; height:22px; border-radius:50%; background:rgba(74,222,128,.15); border:1px solid rgba(74,222,128,.3); display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }

    .auth-right { background:#f8fafc; display:flex; align-items:flex-start; justify-content:center; padding:24px 20px; overflow-y:auto; }
    .auth-card { width:100%; max-width:440px; background:#fff; border-radius:24px; padding:32px 30px; box-shadow:0 4px 6px rgba(0,0,0,.04),0 20px 48px rgba(0,0,0,.08); border:1px solid #e2e8f0; }
    .auth-title { font-family:'Syne',sans-serif; font-size:1.55rem; font-weight:800; color:#0f172a; margin-bottom:4px; }
    .auth-sub { font-size:.83rem; color:#64748b; margin-bottom:22px; }

    /* Steps indicator */
    .step-bar { display:flex; gap:6px; margin-bottom:24px; }
    .step-dot { flex:1; height:3px; border-radius:2px; background:#e2e8f0; transition:background .3s ease; }
    .step-dot.done { background:#186adc; }

    .field { display:flex; flex-direction:column; gap:4px; margin-bottom:12px; }
    .field-label { font-size:.78rem; font-weight:700; color:#374151; }
    .input-wrap { position:relative; }
    .input-icon { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#9ca3af; pointer-events:none; font-size:1rem; }
    .field-input { width:100%; border:1.5px solid #e2e8f0; border-radius:10px; padding:10px 14px 10px 38px; font-size:.88rem; color:#0f172a; background:#fff; outline:none; font-family:inherit; transition:border-color .15s,box-shadow .15s; }
    .field-input:focus { border-color:#186adc; box-shadow:0 0 0 3px rgba(24,106,220,.09); }
    .field-input.err { border-color:#dc2626; }
    .field-input.ok  { border-color:#16a34a; }
    .eye-btn { position:absolute; right:10px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#9ca3af; display:flex; }
    .field-err { font-size:.7rem; color:#dc2626; font-weight:600; display:flex; align-items:center; gap:3px; }

    /* PWD meter */
    .pwd-meter { height:4px; background:#e2e8f0; border-radius:2px; margin-top:5px; overflow:hidden; }
    .pwd-fill  { height:100%; border-radius:2px; transition:width .3s,background .3s; }

    /* OTP grid */
    .otp-pair { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .otp-box { display:flex; flex-direction:column; gap:4px; }
    .otp-label { font-size:.72rem; font-weight:700; color:#374151; display:flex; align-items:center; justify-content:space-between; }
    .otp-input-sm { width:100%; border:1.5px solid #e2e8f0; border-radius:10px; padding:10px 8px; font-size:1.4rem; font-weight:900; letter-spacing:.4em; text-align:center; outline:none; font-family:'Syne',monospace; color:#0f172a; transition:border-color .15s,box-shadow .15s; }
    .otp-input-sm:focus { border-color:#186adc; box-shadow:0 0 0 3px rgba(24,106,220,.09); }
    .otp-input-sm.filled { border-color:#16a34a; background:#f0fdf4; }
    .send-otp-btn { padding:5px 10px; border:1px solid #e2e8f0; background:#f8fafc; border-radius:7px; font-size:.7rem; font-weight:700; cursor:pointer; color:#186adc; transition:all .15s; white-space:nowrap; }
    .send-otp-btn:hover { background:#eff6ff; border-color:#bfdbfe; }
    .send-otp-btn:disabled { opacity:.5; cursor:not-allowed; }

    /* Submit */
    .submit-btn { width:100%; padding:12px; border-radius:12px; border:none; cursor:pointer; font-size:.93rem; font-weight:700; font-family:inherit; display:flex; align-items:center; justify-content:center; gap:8px; background:linear-gradient(135deg,#186adc,#1a7de8); color:#fff; box-shadow:0 4px 14px rgba(24,106,220,.28); transition:all .2s ease; margin-bottom:14px; }
    .submit-btn:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 6px 20px rgba(24,106,220,.38); }
    .submit-btn:disabled { opacity:.6; cursor:not-allowed; transform:none; }
    .spinner { width:17px; height:17px; border:2px solid rgba(255,255,255,.3); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes spin { to{transform:rotate(360deg)} }
    .err-banner { background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:10px 12px; font-size:.8rem; color:#dc2626; display:flex; gap:8px; margin-bottom:12px; }
    .info-notice { background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:8px 12px; font-size:.75rem; color:#166534; margin-top:4px; }
    @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
    .fade-up { animation:fadeUp .25s ease; }
  `],
  template: `
<div class="auth-page">
  <!-- LEFT -->
  <div class="auth-left">
    <div style="position:relative;z-index:1;">
      <a routerLink="/" style="display:block;">
        <img src="assets/durwankur-logo.jpg" alt="Durwankur" style="max-height:50px;border-radius:10px;">
      </a>
      <div class="auth-big-title">Join <span>Durwankur</span> today.</div>
      <p style="color:rgba(255,255,255,.5);font-size:.88rem;line-height:1.75;margin-bottom:28px;">
        India's leading mobile repair training center. Book repairs, learn skills, shop genuine parts.
      </p>
      <div>
        @for (p of perks; track p) {
          <div class="perk-item">
            <div class="perk-check"><span class="i xs" style="color:#4ade80;">check</span></div>
            <span style="font-size:.83rem;color:rgba(255,255,255,.65);">{{ p }}</span>
          </div>
        }
      </div>
    </div>
    <div style="position:relative;z-index:1;font-size:.7rem;color:rgba(255,255,255,.2);margin-top:20px;">
      © {{ year }} Durwankur Mobile Training Center
    </div>
  </div>

  <!-- RIGHT -->
  <div class="auth-right">
    <div class="auth-card">
      <h1 class="auth-title">Create your account</h1>
      <p class="auth-sub">Fill details below and verify your email & phone</p>

      <!-- Step indicator -->
      <div class="step-bar">
        <div class="step-dot done"></div>
        <div class="step-dot" [class.done]="emailOtpSent() || step() >= 2"></div>
        <div class="step-dot" [class.done]="step() >= 3"></div>
      </div>

      @if (errMsg()) {
        <div class="err-banner"><span class="i xs" style="flex-shrink:0;">error</span>{{ errMsg() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="register()">
        <!-- Step 1: Personal info -->
        <div class="fade-up">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="field" style="margin-bottom:10px;">
              <div class="field-label">Full name</div>
              <div class="input-wrap">
                <span class="i input-icon">person</span>
                <input class="field-input" [class.err]="isInvalid('fullName')" formControlName="fullName" placeholder="Your full name" autocomplete="name">
              </div>
              @if (isInvalid('fullName')) { <div class="field-err"><span class="i xs">error</span> Required</div> }
            </div>
            <div class="field" style="margin-bottom:10px;">
              <div class="field-label">Phone</div>
              <div class="input-wrap">
                <span class="i input-icon">phone</span>
                <input class="field-input" [class.err]="isInvalid('phone')" formControlName="phone" placeholder="10-digit number" inputmode="numeric" maxlength="10">
              </div>
              @if (isInvalid('phone')) { <div class="field-err"><span class="i xs">error</span> Required</div> }
            </div>
          </div>

          <div class="field">
            <div class="field-label">Email address</div>
            <div class="input-wrap">
              <span class="i input-icon">mail</span>
              <input class="field-input" [class.err]="isInvalid('email')" [class.ok]="emailOtpSent()" formControlName="email" type="email" placeholder="you@example.com" autocomplete="email">
            </div>
            @if (isInvalid('email')) { <div class="field-err"><span class="i xs">error</span> Valid email required</div> }
          </div>

          <div class="field">
            <div class="field-label">Password</div>
            <div class="input-wrap">
              <span class="i input-icon">lock</span>
              <input class="field-input" [class.err]="isInvalid('password')" [type]="showPwd() ? 'text' : 'password'" formControlName="password" placeholder="Min 8 characters" style="padding-right:38px;" autocomplete="new-password">
              <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())">
                <span class="i xs">{{ showPwd() ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            @if (form.get('password')?.value) {
              <div class="pwd-meter"><div class="pwd-fill" [style.width]="pwdPct+'%'" [style.background]="pwdColor"></div></div>
              <div style="font-size:.7rem;text-align:right;margin-top:3px;" [style.color]="pwdColor">{{ pwdLabel }}</div>
            }
            @if (isInvalid('password')) { <div class="field-err"><span class="i xs">error</span> Minimum 8 characters</div> }
          </div>

          <!-- OTP verification pair -->
          <div class="otp-pair" style="margin-top:14px;margin-bottom:16px;">
            <!-- Email OTP -->
            <div class="otp-box">
              <div class="otp-label">
                <span>Email OTP</span>
                <button type="button" class="send-otp-btn" (click)="sendEmailOtp()" [disabled]="!form.get('email')?.valid || sendingEmailOtp() || emailOtpSent()">
                  {{ sendingEmailOtp() ? '…' : emailOtpSent() ? '✓ Sent' : 'Send' }}
                </button>
              </div>
              <input class="otp-input-sm" [class.filled]="form.get('emailOtp')?.value?.length===6"
                formControlName="emailOtp" type="text" inputmode="numeric" maxlength="6" placeholder="——————">
              @if (emailOtpSent()) {
                <div class="info-notice">✓ OTP sent to your email inbox</div>
              }
            </div>
            <!-- Phone OTP -->
            <div class="otp-box">
              <div class="otp-label">
                <span>Phone OTP</span>
                <button type="button" class="send-otp-btn" (click)="sendPhoneOtp()" [disabled]="!form.get('phone')?.valid || sendingPhoneOtp() || phoneOtpSent()">
                  {{ sendingPhoneOtp() ? '…' : phoneOtpSent() ? '✓ Sent' : 'Send' }}
                </button>
              </div>
              <input class="otp-input-sm" [class.filled]="form.get('phoneOtp')?.value?.length===6"
                formControlName="phoneOtp" type="text" inputmode="numeric" maxlength="6" placeholder="——————">
              @if (phoneOtpSent()) {
                <div class="info-notice">✓ OTP sent to your phone</div>
              }
            </div>
          </div>
        </div>

        <button class="submit-btn" type="submit" [disabled]="busy()">
          @if (busy()) { <div class="spinner"></div> Creating account… }
          @else { <span class="i sm">person_add</span> Create Account }
        </button>
      </form>

      <p style="text-align:center;font-size:.82rem;color:#64748b;">
        Already have an account?
        <a routerLink="/login" style="color:#186adc;font-weight:700;text-decoration:none;"> Sign in →</a>
      </p>
      <p style="text-align:center;font-size:.68rem;color:#94a3b8;margin-top:10px;">
        By creating an account you agree to our Terms of Service &amp; Privacy Policy.
      </p>
    </div>
  </div>
</div>
  `
})
export class RegisterComponent implements OnDestroy {
  private fb    = inject(FormBuilder);
  private auth  = inject(AuthService);
  private router = inject(Router);
  private snack  = inject(MatSnackBar);

  readonly year = new Date().getFullYear();
  readonly showPwd        = signal(false);
  readonly busy           = signal(false);
  readonly errMsg         = signal('');
  readonly sendingEmailOtp = signal(false);
  readonly sendingPhoneOtp = signal(false);
  readonly emailOtpSent   = signal(false);
  readonly phoneOtpSent   = signal(false);
  readonly step           = signal(1);
  private timers: ReturnType<typeof setTimeout>[] = [];

  readonly form = this.fb.group({
    fullName: ['', Validators.required],
    email:    ['', [Validators.required, Validators.email]],
    phone:    ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    emailOtp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    phoneOtp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly perks = [
    'Book repair requests online with real-time tracking',
    'Enroll in certified mobile repair training courses',
    'Shop genuine spare parts with pan-India delivery',
    'Access order history, repair status and invoices',
    'Early access to offers and new batch announcements',
  ];

  get pwdStrength(): number {
    const p = this.form.get('password')?.value || '';
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  }
  get pwdPct():   number { return this.pwdStrength * 25; }
  get pwdLabel(): string { return ['','Weak','Fair','Good','Strong'][this.pwdStrength]; }
  get pwdColor(): string { return ['','#dc2626','#f97316','#eab308','#22c55e'][this.pwdStrength]; }

  isInvalid(ctrl: string): boolean {
    const c = this.form.get(ctrl);
    return !!(c?.invalid && c.touched);
  }

  /**
   * Each button sends only its own OTP channel now — clicking "Send Email OTP" no longer
   * also fires the SMS OTP, and vice versa.
   */
  sendEmailOtp() { this.sendOtp('email'); }
  sendPhoneOtp() { this.sendOtp('phone'); }

  private sendOtp(channel: 'email' | 'phone') {
    const email = this.form.get('email')?.value;
    const phone = this.form.get('phone')?.value;
    if (!email || this.form.get('email')?.invalid) {
      this.snack.open('Enter a valid email first', '', { duration: 3000 }); return;
    }
    if (!phone || !/^\d{10}$/.test(phone)) {
      this.snack.open('Enter a valid 10-digit phone number', '', { duration: 3000 }); return;
    }
    if (channel === 'email' && this.emailOtpSent()) return; // already sent
    if (channel === 'phone' && this.phoneOtpSent()) return; // already sent

    if (channel === 'email') this.sendingEmailOtp.set(true);
    else this.sendingPhoneOtp.set(true);

    this.auth.requestRegistrationOtp(email, phone, channel).subscribe({
      next: () => {
        if (channel === 'email') {
          this.sendingEmailOtp.set(false);
          this.emailOtpSent.set(true);
          this.snack.open('OTP sent to your email!', '', { duration: 4000 });
        } else {
          this.sendingPhoneOtp.set(false);
          this.phoneOtpSent.set(true);
          this.snack.open('OTP sent to your phone!', '', { duration: 4000 });
        }
        if (this.emailOtpSent() || this.phoneOtpSent()) this.step.set(2);
      },
      error: (e) => {
        if (channel === 'email') this.sendingEmailOtp.set(false);
        else this.sendingPhoneOtp.set(false);
        this.errMsg.set(e?.error?.message || 'Could not send OTP. Check your email/phone.');
      }
    });
  }

  register() {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.errMsg.set('Please fill all fields and verify OTPs'); return; }
    this.errMsg.set('');
    this.busy.set(true);
    const v = this.form.value;
    this.auth.register(v.fullName!, v.email!, v.password!, v.phone!, v.emailOtp!, v.phoneOtp!).subscribe({
      next: () => {
        this.snack.open('Account created! Welcome to Durwankur 🎉', '', { duration: 5000 });
        void this.router.navigateByUrl('/');
      },
      error: (e) => {
        this.busy.set(false);
        this.errMsg.set(e?.error?.message || 'Registration failed. Please check your OTPs and try again.');
      }
    });
  }

  ngOnDestroy() { this.timers.forEach(clearTimeout); }
}