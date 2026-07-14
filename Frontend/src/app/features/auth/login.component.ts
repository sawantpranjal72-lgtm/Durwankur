import { CommonModule } from '@angular/common';
import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { MATERIAL_IMPORTS } from '../../shared/material';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, ...MATERIAL_IMPORTS],
  styles: [`
    :host { display:block; }

    /* ── Page shell ─────────────────────────────────────── */
    .auth-page {
      min-height: 100dvh;
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #f8faff;
    }
    @media(max-width:900px) {
      .auth-page { grid-template-columns: 1fr; }
      .auth-left  { display: none !important; }
    }

    /* ── Left panel ─────────────────────────────────────── */
    .auth-left {
      background: #0b0f1a;
      padding: 0;
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
    }

    /* Diagonal mesh lines background */
    .mesh-bg {
      position: absolute; inset: 0; z-index: 0;
      background-image:
        linear-gradient(rgba(99,102,241,.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(99,102,241,.06) 1px, transparent 1px);
      background-size: 48px 48px;
    }

    /* Accent glow blobs */
    .glow-a {
      position: absolute; top: -180px; left: -100px;
      width: 580px; height: 580px; border-radius: 50%;
      background: radial-gradient(circle, rgba(99,102,241,.22) 0%, transparent 65%);
      pointer-events: none; z-index: 1;
    }
    .glow-b {
      position: absolute; bottom: -100px; right: -80px;
      width: 440px; height: 440px; border-radius: 50%;
      background: radial-gradient(circle, rgba(139,92,246,.18) 0%, transparent 65%);
      pointer-events: none; z-index: 1;
    }
    .glow-c {
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%,-50%);
      width: 300px; height: 300px; border-radius: 50%;
      background: radial-gradient(circle, rgba(251,191,36,.04) 0%, transparent 70%);
      pointer-events: none; z-index: 1;
    }

    .left-content {
      position: relative; z-index: 2;
      flex: 1; display: flex; flex-direction: column;
      padding: 44px 52px;
    }

    /* Top bar: logo + home link */
    .left-topbar {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 56px;
    }
    .left-logo-wrap {
      display: flex; align-items: center; gap: 14px;
    }
    .left-logo-ring {
      width: 56px; height: 56px; border-radius: 16px;
      background: rgba(255,255,255,.06);
      border: 1.5px solid rgba(255,255,255,.12);
      display: grid; place-items: center; flex-shrink: 0;
      backdrop-filter: blur(8px);
      overflow: hidden;
    }
    .left-logo-ring img { width: 100%; height: 100%; object-fit: cover; border-radius: 14px; }
    .left-brand-name {
      font-size: .95rem; font-weight: 800; color: #fff;
      letter-spacing: .01em; line-height: 1.3;
    }
    .left-brand-sub { font-size: .7rem; color: rgba(255,255,255,.35); font-weight: 500; }

    .left-topbar-home {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: .75rem; font-weight: 700; color: rgba(255,255,255,.35);
      text-decoration: none; padding: 7px 14px; border-radius: 20px;
      border: 1px solid rgba(255,255,255,.1);
      transition: all .2s;
    }
    .left-topbar-home:hover {
      color: rgba(255,255,255,.7); border-color: rgba(255,255,255,.2);
      background: rgba(255,255,255,.05);
    }

    /* Headline block */
    .left-headline {
      font-size: 3rem; font-weight: 900; color: #fff;
      line-height: 1.07; margin: 0 0 18px; letter-spacing: -.03em;
    }
    .left-headline .accent {
      background: linear-gradient(90deg, #818cf8 0%, #c084fc 50%, #f59e0b 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .left-desc {
      font-size: .92rem; color: rgba(255,255,255,.42);
      line-height: 1.8; max-width: 320px; margin-bottom: 44px;
    }

    /* Stat strip */
    .stat-strip {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 12px; margin-bottom: 40px;
    }
    .stat-card {
      background: rgba(255,255,255,.04);
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 16px; padding: 18px 20px;
      backdrop-filter: blur(10px);
      transition: background .2s;
    }
    .stat-card:hover { background: rgba(255,255,255,.07); }
    .stat-num {
      font-size: 1.7rem; font-weight: 900; color: #fff;
      line-height: 1; margin-bottom: 4px;
    }
    .stat-num .unit { font-size: 1rem; color: rgba(255,255,255,.5); font-weight: 600; }
    .stat-label { font-size: .72rem; color: rgba(255,255,255,.35); font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }

    /* Feature list */
    .feat-list { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    .feat-item {
      display: flex; align-items: center; gap: 14px;
      padding: 13px 16px; border-radius: 12px;
      transition: background .18s; cursor: default;
    }
    .feat-item:hover { background: rgba(255,255,255,.04); }
    .feat-dot {
      width: 8px; height: 8px; border-radius: 50%;
      flex-shrink: 0; margin-left: 4px;
    }
    .feat-dot.indigo { background: #6366f1; box-shadow: 0 0 8px rgba(99,102,241,.6); }
    .feat-dot.violet { background: #8b5cf6; box-shadow: 0 0 8px rgba(139,92,246,.6); }
    .feat-dot.amber  { background: #f59e0b; box-shadow: 0 0 8px rgba(245,158,11,.6); }
    .feat-dot.emerald{ background: #10b981; box-shadow: 0 0 8px rgba(16,185,129,.6); }
    .feat-text { font-size: .85rem; font-weight: 600; color: rgba(255,255,255,.55); }
    .feat-text strong { color: rgba(255,255,255,.88); font-weight: 800; }

    .left-footer {
      margin-top: 28px; font-size: .7rem; color: rgba(255,255,255,.18);
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 20px; border-top: 1px solid rgba(255,255,255,.06);
    }

    /* ── Right panel ────────────────────────────────────── */
    .auth-right {
      display: flex; align-items: center; justify-content: center;
      padding: 32px 20px; background: #f8faff; overflow-y: auto;
    }

    .auth-card {
      width: 100%; max-width: 448px;
      background: #fff;
      border-radius: 24px;
      padding: 40px 38px;
      box-shadow:
        0 1px 3px rgba(0,0,0,.04),
        0 6px 16px rgba(99,102,241,.06),
        0 20px 56px rgba(99,102,241,.09);
      border: 1.5px solid rgba(99,102,241,.09);
    }

    /* Top of card */
    .card-top {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 32px;
    }
    .card-logo-wrap {
      display: flex; align-items: center; gap: 12px;
    }
    .card-logo-img {
      width: 52px; height: 52px; border-radius: 14px;
      object-fit: cover;
      box-shadow: 0 4px 12px rgba(99,102,241,.2);
      border: 2px solid rgba(99,102,241,.12);
    }
    .card-brand-name { font-size: .9rem; font-weight: 800; color: #1e293b; line-height: 1.3; }
    .card-brand-sub  { font-size: .7rem; color: #94a3b8; font-weight: 500; }

    .card-home-btn {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: .75rem; font-weight: 700; color: #6366f1;
      text-decoration: none; padding: 7px 13px; border-radius: 20px;
      background: rgba(99,102,241,.07);
      border: 1px solid rgba(99,102,241,.18);
      transition: all .18s; white-space: nowrap;
    }
    .card-home-btn:hover {
      background: rgba(99,102,241,.12);
      transform: translateX(-2px);
    }

    .card-title {
      font-size: 1.6rem; font-weight: 900; color: #0f172a;
      line-height: 1.2; margin: 0 0 4px;
    }
    .card-sub { font-size: .85rem; color: #64748b; margin-bottom: 28px; }

    /* Method tabs - pill style */
    .method-tabs {
      display: grid; grid-template-columns: 1fr 1fr;
      background: #f1f5f9; border-radius: 14px;
      padding: 4px; margin-bottom: 26px; gap: 0;
    }
    .method-tab {
      padding: 11px 0; border: none; background: transparent;
      border-radius: 10px; font-size: .82rem; font-weight: 700; cursor: pointer;
      color: #94a3b8; transition: all .2s;
      display: flex; align-items: center; justify-content: center; gap: 7px;
    }
    .method-tab .mi { font-size: .95rem; }
    .method-tab.active {
      background: #fff; color: #4f46e5;
      box-shadow: 0 2px 8px rgba(0,0,0,.08), 0 0 0 1px rgba(99,102,241,.1);
    }

    /* ── Form fields ─────────────────────────────────────── */
    .field { margin-bottom: 18px; }
    .field-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 7px;
    }
    .field-label {
      font-size: .78rem; font-weight: 800; color: #334155; letter-spacing: .01em;
    }
    .forgot-link {
      font-size: .76rem; font-weight: 700; color: #6366f1;
      text-decoration: none; transition: color .15s;
    }
    .forgot-link:hover { color: #4338ca; text-decoration: underline; }

    .input-wrap { position: relative; }
    .field-prefix {
      position: absolute; left: 0; top: 0; bottom: 0;
      width: 46px; display: flex; align-items: center; justify-content: center;
      color: #94a3b8; pointer-events: none; z-index: 1;
      transition: color .15s;
    }
    .field-prefix .mi { font-size: 1.1rem; }
    .input-wrap:focus-within .field-prefix { color: #6366f1; }

    .field-input {
      width: 100%; border: 1.5px solid #e2e8f0; border-radius: 12px;
      padding: 13px 14px 13px 46px;
      font-size: .92rem; color: #0f172a; background: #f8faff; outline: none;
      font-family: inherit; transition: all .18s; box-sizing: border-box;
    }
    .field-input::placeholder { color: #b0bec5; }
    .field-input:focus {
      border-color: #6366f1; background: #fff;
      box-shadow: 0 0 0 4px rgba(99,102,241,.1);
    }
    .field-input.err { border-color: #ef4444; background: #fff8f8; box-shadow: 0 0 0 4px rgba(239,68,68,.08); }
    .field-input.ok  { border-color: #22c55e; }
    .eye-btn {
      position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer; color: #94a3b8;
      display: flex; align-items: center; padding: 5px; border-radius: 8px;
      transition: color .15s; z-index: 1;
    }
    .eye-btn:hover { color: #6366f1; }
    .field-err {
      margin-top: 5px; display: flex; align-items: center; gap: 5px;
      font-size: .74rem; color: #ef4444; font-weight: 600;
    }

    /* Remember me */
    .check-row {
      display: flex; align-items: center; gap: 9px;
      margin-bottom: 20px; cursor: pointer;
    }
    .check-box {
      width: 18px; height: 18px; border-radius: 5px; border: 1.5px solid #d1d5db;
      display: grid; place-items: center; flex-shrink: 0; background: #fff;
      transition: all .15s;
    }
    .check-box.checked { background: #6366f1; border-color: #6366f1; }
    .check-box .mi { font-size: .85rem; color: #fff; }
    .check-label { font-size: .82rem; color: #475569; font-weight: 500; select: none; }

    /* Banners */
    .banner {
      display: flex; align-items: flex-start; gap: 9px;
      border-radius: 12px; padding: 13px 15px;
      font-size: .82rem; font-weight: 500; margin-bottom: 18px;
      line-height: 1.55;
    }
    .banner .mi { font-size: 1.05rem; flex-shrink: 0; margin-top: 1px; }
    .banner.err   { background: #fff1f1; border: 1.5px solid #fca5a5; color: #dc2626; }
    .banner.info  { background: #eef2ff; border: 1.5px solid #c7d2fe; color: #4338ca; }
    .banner.success { background: #f0fdf4; border: 1.5px solid #86efac; color: #166534; }

    /* Submit button */
    .submit-btn {
      width: 100%; padding: 14px;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: #fff; border: none; border-radius: 12px;
      font-size: .95rem; font-weight: 800; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 9px;
      transition: all .2s; margin-bottom: 12px;
      box-shadow: 0 4px 18px rgba(99,102,241,.3);
      letter-spacing: .01em; font-family: inherit;
    }
    .submit-btn:hover:not(:disabled) {
      transform: translateY(-2px); box-shadow: 0 8px 28px rgba(99,102,241,.42);
    }
    .submit-btn:active:not(:disabled) { transform: translateY(0); }
    .submit-btn:disabled { opacity: .6; cursor: not-allowed; transform: none; }
    .submit-btn.green {
      background: linear-gradient(135deg, #059669, #10b981);
      box-shadow: 0 4px 16px rgba(5,150,105,.28);
    }
    .submit-btn.green:hover:not(:disabled) { box-shadow: 0 8px 24px rgba(5,150,105,.38); }
    .submit-btn.outline {
      background: #fff; color: #475569;
      border: 1.5px solid #e2e8f0; box-shadow: none;
    }
    .submit-btn.outline:hover:not(:disabled) {
      border-color: #c7d2fe; color: #4f46e5;
      box-shadow: 0 2px 8px rgba(99,102,241,.1); transform: none;
    }

    .spinner {
      width: 18px; height: 18px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
      animation: spin .65s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* OTP input */
    .otp-wrap { position: relative; margin-bottom: 6px; }
    .otp-input {
      width: 100%; text-align: center; letter-spacing: .6em;
      font-size: 2rem; font-weight: 900; color: #0f172a;
      border: 1.5px solid #e2e8f0; border-radius: 14px;
      padding: 18px 14px; background: #f8faff; outline: none;
      font-family: monospace; transition: all .18s; box-sizing: border-box;
    }
    .otp-input:focus { border-color: #6366f1; background: #fff; box-shadow: 0 0 0 4px rgba(99,102,241,.1); }
    .otp-input.filled { border-color: #22c55e; background: #f0fff8; }
    .otp-meta {
      display: flex; justify-content: space-between; align-items: center;
      margin-top: 8px; margin-bottom: 20px;
    }
    .otp-countdown { font-size: .77rem; color: #94a3b8; font-weight: 600; display: flex; align-items: center; gap: 4px; }
    .otp-countdown.urgent { color: #ef4444; }
    .otp-resend {
      background: none; border: none; cursor: pointer;
      font-size: .77rem; color: #6366f1; font-weight: 800; font-family: inherit;
      display: flex; align-items: center; gap: 4px;
    }

    /* Divider */
    .or-divider {
      display: flex; align-items: center; gap: 12px; margin: 2px 0 14px;
    }
    .or-divider::before, .or-divider::after {
      content: ''; flex: 1; height: 1px; background: #f1f5f9;
    }
    .or-divider span { font-size: .73rem; color: #cbd5e1; font-weight: 700; letter-spacing: .04em; }

    /* Footer links */
    .card-footer-link {
      text-align: center; font-size: .83rem; color: #64748b; margin-top: 18px;
    }
    .card-footer-link a {
      color: #6366f1; font-weight: 800; text-decoration: none;
    }
    .card-footer-link a:hover { text-decoration: underline; }

    /* Trust strip */
    .trust-strip {
      display: flex; align-items: center; justify-content: center;
      flex-wrap: wrap; gap: 5px 10px;
      margin-top: 18px; padding-top: 16px;
      border-top: 1px solid #f1f5f9;
    }
    .trust-chip {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: .7rem; font-weight: 700; color: #94a3b8;
    }
    .trust-chip .mi { font-size: .85rem; color: #10b981; }
    .trust-sep { color: #e2e8f0; font-size: .8rem; }

    .fade-up { animation: fadeUp .22s ease; }
    @keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }

    /* OTP sent email card */
    .otp-sent-card {
      background: linear-gradient(135deg, #f0fdf4, #ecfdf5);
      border: 1.5px solid #a7f3d0; border-radius: 16px;
      padding: 20px; text-align: center; margin-bottom: 22px;
    }
    .otp-sent-icon {
      width: 52px; height: 52px; border-radius: 16px;
      background: linear-gradient(135deg, #10b981, #059669);
      display: grid; place-items: center; margin: 0 auto 12px;
      box-shadow: 0 4px 14px rgba(16,185,129,.3);
    }
    .otp-sent-title { font-size: .93rem; font-weight: 800; color: #064e3b; margin-bottom: 4px; }
    .otp-sent-sub { font-size: .78rem; color: #065f46; line-height: 1.6; }
    .otp-sent-email { font-weight: 800; }
  `],
  template: `
<div class="auth-page">

  <!-- ══ LEFT PANEL ═══════════════════════════════════════════ -->
  <div class="auth-left">
    <div class="mesh-bg"></div>
    <div class="glow-a"></div>
    <div class="glow-b"></div>
    <div class="glow-c"></div>

    <div class="left-content">
      <!-- Top bar: logo + home link -->
      <div class="left-topbar">
        <div class="left-logo-wrap">
          <div class="left-logo-ring">
            <img src="assets/durwankur-logo.jpg" alt="Durwankur"
              onerror="this.style.display='none'">
          </div>
          <div>
            <div class="left-brand-name">Durwankur Training</div>
            <div class="left-brand-sub">Mobile Repair Academy · Pune</div>
          </div>
        </div>
        <a routerLink="/" class="left-topbar-home">
          <span class="material-symbols-rounded" style="font-size:.9rem;">home</span> Home
        </a>
      </div>

      <!-- Headline -->
      <h1 class="left-headline">
        Learn. Repair.<br>
        <span class="accent">Grow faster.</span>
      </h1>
      <p class="left-desc">
        India's leading mobile repair training center. Expert courses, certified technicians, genuine parts — all in one platform.
      </p>

      <!-- Stat strip -->
      <div class="stat-strip">
        <div class="stat-card">
          <div class="stat-num">2K<span class="unit">+</span></div>
          <div class="stat-label">Students Trained</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">98<span class="unit">%</span></div>
          <div class="stat-label">Placement Rate</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">500<span class="unit">+</span></div>
          <div class="stat-label">Spare Parts</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">5<span class="unit">★</span></div>
          <div class="stat-label">Google Rating</div>
        </div>
      </div>

      <!-- Feature list -->
      <div class="feat-list">
        @for (f of features; track f.label) {
          <div class="feat-item">
            <div class="feat-dot" [class]="f.color"></div>
            <div class="feat-text"><strong>{{ f.bold }}</strong> {{ f.rest }}</div>
          </div>
        }
      </div>

      <div class="left-footer">
        <span>© {{ year }} Durwankur Mobile Training Center</span>
        <span>v8.0 · Pune, Maharashtra</span>
      </div>
    </div>
  </div>

  <!-- ══ RIGHT PANEL ══════════════════════════════════════════ -->
  <div class="auth-right">
    <div class="auth-card">

      <!-- Card top: logo + home button -->
      <div class="card-top">
        <div class="card-logo-wrap">
          <img src="assets/durwankur-logo.jpg" alt="Durwankur" class="card-logo-img"
            onerror="this.style.display='none'">
          <div>
            <div class="card-brand-name">Durwankur</div>
            <div class="card-brand-sub">Training Center</div>
          </div>
        </div>
        <a routerLink="/" class="card-home-btn">
          <span class="material-symbols-rounded" style="font-size:.9rem;">arrow_back</span>
          Back to Home
        </a>
      </div>

      <h1 class="card-title">Welcome back</h1>
      <p class="card-sub">Sign in to access your repairs, courses and orders</p>

      <!-- Method tabs -->
      <div class="method-tabs">
        <button class="method-tab" [class.active]="method==='password'"
          (click)="setMethod('password')" type="button">
          <span class="material-symbols-rounded mi">lock</span> Password
        </button>
        <button class="method-tab" [class.active]="method==='otp'"
          (click)="setMethod('otp')" type="button">
          <span class="material-symbols-rounded mi">sms</span> OTP Login
        </button>
      </div>

      <!-- ── PASSWORD LOGIN ─────────────────────────────── -->
      @if (method === 'password' && !showOtpVerify()) {
        <div class="fade-up">
          <div class="field">
            <div class="field-header"><span class="field-label">Email address</span></div>
            <div class="input-wrap">
              <div class="field-prefix"><span class="material-symbols-rounded mi">mail</span></div>
              <input class="field-input"
                [class.err]="form.controls.email.invalid && form.controls.email.touched"
                [class.ok]="form.controls.email.valid && form.controls.email.touched"
                type="email" [formControl]="form.controls.email"
                placeholder="you@example.com" autocomplete="email">
            </div>
            @if (form.controls.email.invalid && form.controls.email.touched) {
              <div class="field-err">
                <span class="material-symbols-rounded" style="font-size:.85rem;">error</span>
                Enter a valid email address
              </div>
            }
          </div>

          <div class="field">
            <div class="field-header">
              <span class="field-label">Password</span>
              <a routerLink="/forgot-password" class="forgot-link">Forgot password?</a>
            </div>
            <div class="input-wrap">
              <div class="field-prefix"><span class="material-symbols-rounded mi">lock</span></div>
              <input class="field-input"
                [class.err]="form.controls.password.invalid && form.controls.password.touched"
                [type]="showPwd() ? 'text' : 'password'"
                [formControl]="form.controls.password"
                placeholder="Your password" autocomplete="current-password"
                style="padding-right:48px;">
              <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())" tabindex="-1">
                <span class="material-symbols-rounded" style="font-size:1.1rem;">
                  {{ showPwd() ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
            @if (form.controls.password.invalid && form.controls.password.touched) {
              <div class="field-err">
                <span class="material-symbols-rounded" style="font-size:.85rem;">error</span>
                Password is required
              </div>
            }
          </div>

          <label class="check-row" (click)="rememberMe = !rememberMe; $event.preventDefault()">
            <div class="check-box" [class.checked]="rememberMe">
              @if (rememberMe) { <span class="material-symbols-rounded mi">check</span> }
            </div>
            <span class="check-label">Keep me signed in for 30 days</span>
          </label>

          @if (errMsg()) {
            <div class="banner err">
              <span class="material-symbols-rounded mi">error</span>
              {{ errMsg() }}
            </div>
          }

          <button class="submit-btn" type="button" (click)="login()" [disabled]="busy()">
            @if (busy()) { <div class="spinner"></div> Signing in… }
            @else { <span class="material-symbols-rounded">login</span> Sign In }
          </button>

          <div class="or-divider"><span>OR</span></div>

          <button type="button" class="submit-btn green" (click)="startOtp()">
            <span class="material-symbols-rounded">sms</span> Sign in with OTP instead
          </button>
        </div>
      }

      <!-- ── OTP EMAIL REQUEST ──────────────────────────── -->
      @if (method === 'otp' && !showOtpVerify()) {
        <div class="fade-up">
          <div class="banner info">
            <span class="material-symbols-rounded mi">info</span>
            Enter your registered email and we'll send a one-time password instantly.
          </div>
          <div class="field">
            <div class="field-header"><span class="field-label">Email address</span></div>
            <div class="input-wrap">
              <div class="field-prefix"><span class="material-symbols-rounded mi">mail</span></div>
              <input class="field-input" type="email" [(ngModel)]="otpEmail"
                placeholder="you@example.com" (keydown.enter)="requestOtp()">
            </div>
          </div>
          @if (errMsg()) {
            <div class="banner err">
              <span class="material-symbols-rounded mi">error</span>{{ errMsg() }}
            </div>
          }
          <button class="submit-btn" type="button" (click)="requestOtp()" [disabled]="busy() || !otpEmail">
            @if (busy()) { <div class="spinner"></div> Sending OTP… }
            @else { <span class="material-symbols-rounded">send</span> Send OTP to Email }
          </button>
        </div>
      }

      <!-- ── OTP VERIFY ─────────────────────────────────── -->
      @if (showOtpVerify()) {
        <div class="fade-up">
          <div class="otp-sent-card">
            <div class="otp-sent-icon">
              <span class="material-symbols-rounded" style="color:#fff;font-size:1.5rem;">mark_email_read</span>
            </div>
            <div class="otp-sent-title">OTP Sent!</div>
            <div class="otp-sent-sub">
              Check your inbox at<br>
              <span class="otp-sent-email">{{ otpEmail || form.controls.email.value }}</span>
              <br><span style="font-size:.72rem;color:#6ee7b7;">Also check spam/junk folder</span>
            </div>
          </div>

          <div class="field">
            <div class="field-header">
              <span class="field-label" style="display:block;text-align:center;width:100%;">Enter your 6-digit OTP</span>
            </div>
            <div class="otp-wrap">
              <input class="otp-input" [class.filled]="otp.length===6"
                type="text" inputmode="numeric" [(ngModel)]="otp" maxlength="6"
                placeholder="· · · · · ·" (input)="onOtpInput()" autocomplete="one-time-code">
            </div>
            <div class="otp-meta">
              <span class="otp-countdown" [class.urgent]="countdown() <= 30">
                <span class="material-symbols-rounded" style="font-size:.85rem;">schedule</span>
                @if (countdown() > 0) { Expires in {{ countdown() }}s }
                @else { OTP expired }
              </span>
              @if (countdown() <= 0) {
                <button type="button" class="otp-resend" (click)="resendOtp()">
                  <span class="material-symbols-rounded" style="font-size:.85rem;">refresh</span> Resend
                </button>
              }
            </div>
          </div>

          @if (errMsg()) {
            <div class="banner err">
              <span class="material-symbols-rounded mi">error</span>{{ errMsg() }}
            </div>
          }

          <button class="submit-btn" type="button" (click)="verifyOtp()"
            [disabled]="otp.length < 6 || busy() || countdown() <= 0">
            @if (busy()) { <div class="spinner"></div> Verifying… }
            @else { <span class="material-symbols-rounded">check_circle</span> Verify & Sign In }
          </button>

          <button type="button" class="submit-btn outline" (click)="backToForm()">
            ← Back to Sign In
          </button>
        </div>
      }

      <div class="card-footer-link">
        Don't have an account?
        <a routerLink="/register">Create one free →</a>
      </div>

      <div class="trust-strip">
        <div class="trust-chip"><span class="material-symbols-rounded mi">lock</span> 256-bit SSL</div>
        <span class="trust-sep">·</span>
        <div class="trust-chip"><span class="material-symbols-rounded mi">verified_user</span> Secure Auth</div>
        <span class="trust-sep">·</span>
        <div class="trust-chip"><span class="material-symbols-rounded mi">shield</span> Privacy First</div>
      </div>
    </div>
  </div>
</div>
  `
})
export class LoginComponent implements OnInit, OnDestroy {

  
  private fb     = inject(FormBuilder);
  private auth   = inject(AuthService);
  private router = inject(Router);
  private snack  = inject(MatSnackBar);

  readonly year = new Date().getFullYear();

  method: 'password' | 'otp' = 'password';
  readonly showOtpVerify = signal(false);
  readonly showPwd       = signal(false);
  readonly busy          = signal(false);
  readonly errMsg        = signal('');
  readonly countdown     = signal(0);
  otp = '';
  otpEmail = '';
  rememberMe = true;
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly form = this.fb.group({
    email:    ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  readonly features = [
    { color:'indigo', bold:'Certified courses', rest:'in mobile chip-level repair', label:'courses' },
    { color:'violet', bold:'Expert repairs',    rest:'with real-time tracking', label:'repairs' },
    { color:'amber',  bold:'500+ genuine parts',rest:'with Pan-India delivery', label:'parts' },
    { color:'emerald',bold:'Secure payments',   rest:'via Razorpay with GST invoices', label:'pay' },
  ];

  ngOnInit() {}
  ngOnDestroy() { this.clearTimer(); }

  setMethod(m: 'password' | 'otp') {
    this.method = m;
    this.showOtpVerify.set(false);
    this.errMsg.set('');
    this.otp = '';
    this.clearTimer();
  }

  login() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.errMsg.set('');
    this.busy.set(true);
    this.auth.login(this.form.value.email!, this.form.value.password!, this.rememberMe).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (e) => {
        this.busy.set(false);
        this.errMsg.set(e?.error?.message || 'Invalid email or password. Please try again.');
      }
    });
  }

  startOtp() {
    const email = this.form.value.email || '';
    if (email) { this.otpEmail = email; }
    this.method = 'otp';
    if (this.otpEmail) this.requestOtp();
  }

  requestOtp() {
    if (!this.otpEmail) { this.errMsg.set('Please enter your email address.'); return; }
    this.errMsg.set('');
    this.busy.set(true);
    this.auth.requestOtp(this.otpEmail).subscribe({
      next: () => {
        this.busy.set(false);
        this.showOtpVerify.set(true);
        this.startCountdown(600);
        this.snack.open('OTP sent — check your email inbox', '', { duration: 4000 });
      },
      error: (e) => {
        this.busy.set(false);
        this.errMsg.set(e?.error?.message || 'Could not send OTP. Ensure your email is registered.');
      }
    });
  }

  verifyOtp() {
    if (this.otp.length < 6) return;
    this.errMsg.set('');
    this.busy.set(true);
    this.auth.verifyOtp(this.otpEmail, this.otp).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (e) => {
        this.busy.set(false);
        this.errMsg.set(e?.error?.message || 'Invalid OTP. Please check and try again.');
        this.otp = '';
      }
    });
  }

  onOtpInput() {
    this.otp = this.otp.replace(/\D/g, '').slice(0, 6);
    if (this.otp.length === 6) setTimeout(() => this.verifyOtp(), 180);
  }

  resendOtp() { this.otp = ''; this.errMsg.set(''); this.requestOtp(); }

  backToForm() {
    this.showOtpVerify.set(false);
    this.otp = '';
    this.errMsg.set('');
    this.clearTimer();
  }

  private startCountdown(s: number) {
    this.clearTimer();
    this.countdown.set(s);
    this.timer = setInterval(() => this.countdown.update(v => { if (v <= 1) { this.clearTimer(); return 0; } return v - 1; }), 1000);
  }
  private clearTimer() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
}
