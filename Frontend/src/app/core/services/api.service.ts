import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private buildParams(params: Record<string, unknown> = {}): HttpParams {
    let p = new HttpParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v)); });
    return p;
  }

  get<T>(path: string, params: Record<string, unknown> = {}): Observable<T> {
    return this.http.get<{ data: T }>(this.base + path, { params: this.buildParams(params) }).pipe(map(r => r.data ?? (r as any)));
  }

  post<T>(path: string, body: Record<string, unknown> = {}, headers: Record<string, string> = {}): Observable<T> {
    return this.http.post<{ data: T }>(this.base + path, body, { headers }).pipe(map(r => r.data ?? (r as any)));
  }

  put<T>(path: string, body: Record<string, unknown> = {}): Observable<T> {
    return this.http.put<{ data: T }>(this.base + path, body).pipe(map(r => r.data ?? (r as any)));
  }

  patch<T>(path: string, body: Record<string, unknown> = {}): Observable<T> {
    return this.http.patch<{ data: T }>(this.base + path, body).pipe(map(r => r.data ?? (r as any)));
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<{ data: T }>(this.base + path).pipe(map(r => r.data ?? (r as any)));
  }

  upload<T>(path: string, file: File): Observable<T> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ data: T }>(this.base + path, body).pipe(map(r => r.data ?? (r as any)));
  }

  download(path: string): Observable<Blob> {
    return this.http.get(this.base + path, { responseType: 'blob' });
  }
}
