import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import type { RequestStatus } from '../core/api.service';
import { NO_TRACK_KEY } from '../core/analytics.service';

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

export type ReviewStatus = 'pending' | 'approved' | 'hidden';

export interface AdminReview {
  _id: string;
  trackingCode: string;
  rating: number;
  comment: string;
  name: string;
  city: string;
  machineCategory: string;
  language: 'fr' | 'ar' | 'en';
  status: ReviewStatus;
  createdAt: string;
  /** The request it belongs to (null if that request was deleted) */
  request: { _id: string; company: string; contactName: string; phone: string; city: string } | null;
}

export interface Count {
  key: string;
  count: number;
}

/** Website traffic for the last 7, 30 or 90 days (see the backend's GET /api/admin/traffic) */
export interface Traffic {
  days: number;
  /** sent: counted visitors who sent the request form */
  totals: { visitors: number; pageViews: number; visits: number; requests: number; sent: number };
  previous: { visitors: number; pageViews: number; visits: number; requests: number; sent: number };
  daily: { date: string; visitors: number; views: number }[];
  pages: { path: string; views: number; visitors: number }[];
  sources: Count[];
  countries: Count[];
  devices: Count[];
  languages: Count[];
  byHour: number[];
  contacts: { call: number; whatsapp: number; email: number; track: number };
  funnel: { step: 'form' | 'form_step2' | 'form_step3' | 'form_sent'; visitors: number }[];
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
        // This browser is Mongi Bey's: his own visits to the website are not counted in the statistics
        localStorage.setItem(NO_TRACK_KEY, '1');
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

  private params(f: object): HttpParams {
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

  /** Reviews waiting for approval (badge in the admin menu) */
  readonly pendingReviews = signal(0);

  reviews(status?: ReviewStatus): Observable<{ items: AdminReview[]; counts: Record<ReviewStatus, number> }> {
    return this.http
      .get<{ items: AdminReview[]; counts: Record<ReviewStatus, number> }>(`${this.base}/admin/reviews`, { params: this.params({ status }) })
      .pipe(tap((r) => this.pendingReviews.set(r.counts.pending)));
  }

  setReviewStatus(id: string, status: ReviewStatus): Observable<AdminReview> {
    return this.http.patch<AdminReview>(`${this.base}/admin/reviews/${id}`, { status });
  }

  deleteReview(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/reviews/${id}`);
  }

  traffic(days: 7 | 30 | 90): Observable<Traffic> {
    return this.http.get<Traffic>(`${this.base}/admin/traffic`, { params: this.params({ days }) });
  }

  photo(fileId: string): Observable<Blob> {
    return this.http.get(`${this.base}/admin/photos/${fileId}`, { responseType: 'blob' });
  }

  exportCsv(f: Filters): Observable<Blob> {
    return this.http.get(`${this.base}/admin/requests/export.csv`, { params: this.params(f), responseType: 'blob' });
  }
}
