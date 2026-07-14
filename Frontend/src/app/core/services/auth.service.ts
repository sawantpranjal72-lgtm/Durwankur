import { Injectable, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, UserProfile } from '../models';
import { ApiService } from './api.service';

const TOKEN_KEY = 'dmtc_token';
const USER_KEY  = 'dmtc_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api    = inject(ApiService);
  private readonly router = inject(Router);

  private _token = signal<string | null>(this._loadToken());
  private _user  = signal<UserProfile | null>(this._loadUser());

  readonly token     = this._token.asReadonly();
  readonly user      = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());
  readonly isAdmin    = computed(() => {
    const r = this._user()?.role;
    return r === 'ADMIN' || r === 'SUPER_ADMIN';
  });
  readonly isSuperAdmin = computed(() => this._user()?.role === 'SUPER_ADMIN');
  readonly isStaff      = computed(() => {
    const r = this._user()?.role;
    return r === 'ADMIN' || r === 'SUPER_ADMIN' || r === 'STAFF';
  });

  login(email: string, password: string, remember = true): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/login', { email, password })
      .pipe(tap(res => this._store(res, remember)));
  }

  requestRegistrationOtp(email: string, phone: string, channel?: 'email' | 'phone'): Observable<void> {
    return this.api.post<void>('/auth/register/otp/request', { email, phone, channel: channel || null });
  }

  register(fullName: string, email: string, password: string, phone: string, emailOtp: string, phoneOtp: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/register', { fullName, email, password, phone, emailOtp, phoneOtp })
      .pipe(tap(res => this._store(res)));
  }

  requestOtp(email: string): Observable<void> {
    return this.api.post<void>('/auth/otp/request', { email });
  }

  verifyOtp(email: string, code: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/otp/verify', { email, code })
      .pipe(tap(res => this._store(res)));
  }

  forgotPassword(email: string): Observable<void> {
    return this.api.post<void>('/auth/forgot-password', { email });
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.api.post<void>('/auth/reset-password', { token, newPassword });
  }

  refreshProfile(): Observable<UserProfile> {
    return this.api.get<UserProfile>('/users/me').pipe(tap(u => {
      this._user.set(u);
      this._activeStorage().setItem(USER_KEY, JSON.stringify(u));
    }));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._user.set(null);
    void this.router.navigateByUrl('/login');
  }

  private _store(res: AuthResponse, remember = true): void {
    const storage = remember ? localStorage : sessionStorage;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    storage.setItem(TOKEN_KEY, res.token);
    storage.setItem(USER_KEY, JSON.stringify(res.user));
    this._token.set(res.token);
    this._user.set(res.user);
  }

  private _loadToken(): string | null { return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY); }
  private _loadUser(): UserProfile | null {
    try { return JSON.parse(localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY) ?? 'null'); } catch { return null; }
  }

  private _activeStorage(): Storage {
    return localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  }
}