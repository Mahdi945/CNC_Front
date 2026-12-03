import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import type { RequestStatus } from '../core/api.service';

export interface AdminRequest {
  _id: string;
  trackingCode: string;
  type: string;
  machineCategory: string;
  machineBrand: string;
  machineModel: string;
  controller: string;
  errorCode: string;
  urgency: 'normal' | 'urgent' | 'stopped';
  description: string;
  photos: { fileId: string; filename: string; contentType: string; size: number }[];
  company: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  /** The point the customer confirmed on the map, and how they found it (accuracy in metres, GPS only) */
  place?: { lat: number; lng: number; source: 'gps' | 'link' | 'search' | 'pin'; accuracy: number | null; label?: string } | null;
  /** Google Maps link (or "lat, lng") given by the customer */
  mapsLink?: string;
  preferredContact: 'phone' | 'whatsapp' | 'email';
  language: 'fr' | 'ar' | 'en';
  status: RequestStatus;
  scheduledAt: string | null;
  history: { status: RequestStatus; note: string; at: string }[];
  adminNotes: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface Stats {
  total: number;
  open: number;
  urgentOpen: number;
  byStatus: Record<RequestStatus, number>;
  byMachine: { machine: string; count: number }[];
  last30Days: { date: string; count: number }[];
  avgResolutionHours: number | null;
}

export interface Filters {
  status?: string;
  urgency?: string;
  machine?: string;
  q?: string;
  page?: number;
}

const TOKEN_KEY = 'cnc-admin-token';

/** Result of the e-mail to the customer after an update (see the backend's PATCH /api/admin/requests/:id) */
export type Notification = 'none' | 'sent' | 'disabled' | 'failed';

/** True when the token's expiry date (exp, in seconds) has passed, or when it cannot be read. */
function tokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

/** Admin login (token kept in this browser) and calls to the protected API. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly base = `${environment.apiUrl}/api`;

  private readonly token = signal<string | null>(this.browser ? localStorage.getItem(TOKEN_KEY) : null);
  readonly email = signal<string | null>(this.browser ? localStorage.getItem(`${TOKEN_KEY}-email`) : null);

  /** Logged in with a token that has not expired yet (checked on every navigation, not cached). */
  loggedIn(): boolean {
    const token = this.token();
    return !!token && !tokenExpired(token);
  }

  getToken(): string | null {
    return this.token();
  }

  login(email: string, password: string): Observable<{ token: string; email: string }> {
    return this.http.post<{ token: string; email: string }>(`${this.base}/auth/login`, { email, password }).pipe(
      tap((r) => {
        localStorage.setItem(TOKEN_KEY, r.token);
        localStorage.setItem(`${TOKEN_KEY}-email`, r.email);
        this.token.set(r.token);
        this.email.set(r.email);
      }),
    );
  }

  logout(redirect = true): void {
    if (this.browser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(`${TOKEN_KEY}-email`);
    }
    this.token.set(null);
    this.email.set(null);
    if (redirect) this.router.navigate(['/admin/login']);
  }

  private params(f: Filters): HttpParams {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '' && v !== null) p = p.set(k, String(v));
    return p;
  }

  list(f: Filters): Observable<Page<AdminRequest>> {
    return this.http.get<Page<AdminRequest>>(`${this.base}/admin/requests`, { params: this.params(f) });
  }

  get(id: string): Observable<AdminRequest> {
    return this.http.get<AdminRequest>(`${this.base}/admin/requests/${id}`);
  }

  update(
    id: string,
    body: { status?: RequestStatus; scheduledAt?: string | null; note?: string; adminNotes?: string; notifyCustomer?: boolean },
  ): Observable<AdminRequest & { notification: Notification }> {
    return this.http.patch<AdminRequest & { notification: Notification }>(`${this.base}/admin/requests/${id}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/requests/${id}`);
  }

  stats(): Observable<Stats> {
    return this.http.get<Stats>(`${this.base}/admin/stats`);
  }

  photo(fileId: string): Observable<Blob> {
    return this.http.get(`${this.base}/admin/photos/${fileId}`, { responseType: 'blob' });
  }

  exportCsv(f: Filters): Observable<Blob> {
    return this.http.get(`${this.base}/admin/requests/export.csv`, { params: this.params(f), responseType: 'blob' });
  }
}
