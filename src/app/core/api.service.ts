import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type RequestStatus = 'new' | 'scheduled' | 'in_progress' | 'waiting_parts' | 'done' | 'cancelled';

/** A visit on site: a repair can take several (date, and what it is for) */
export interface Visit {
  at: string;
  label: string;
}

export interface PublicRequest {
  trackingCode: string;
  status: RequestStatus;
  machineCategory: string;
  machineBrand: string;
  machineModel: string;
  urgency: string;
  visits: Visit[];
  createdAt: string;
  updatedAt: string;
  /** note: the message written for the customer at that step ('' when none) */
  history: { status: RequestStatus; at: string; note: string }[];
  /** allowed: the job is done and no review was sent yet */
  review?: { allowed: boolean; sent: boolean; rating: number | null };
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string;
  name: string;
  city: string;
  machineCategory: string;
  language: string;
  createdAt: string;
}

export interface ReviewList {
  items: PublicReview[];
  count: number;
  average: number | null;
}

/** Calls to the public part of the backend (no login needed). */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  readonly base = environment.apiUrl;

  /** Sends a service request (multipart, with photos). Emits upload progress events. */
  createRequest(form: FormData): Observable<HttpEvent<{ trackingCode: string }>> {
    return this.http.post<{ trackingCode: string }>(`${this.base}/api/requests`, form, {
      reportProgress: true,
      observe: 'events',
    });
  }

  /** POST so the customer's e-mail or phone never appears in URLs or server logs. */
  track(code: string, contact: string): Observable<PublicRequest> {
    return this.http.post<PublicRequest>(`${this.base}/api/requests/track`, { code, contact });
  }

  /** Approved reviews, newest first */
  reviews(): Observable<ReviewList> {
    return this.http.get<ReviewList>(`${this.base}/api/reviews`);
  }

  /** Review of a finished request (same code + contact as the tracking page) */
  sendReview(body: { code: string; contact: string; rating: number; comment: string; name: string; language: string }): Observable<{ status: string }> {
    return this.http.post<{ status: string }>(`${this.base}/api/reviews`, body);
  }
}
