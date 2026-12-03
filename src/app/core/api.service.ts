import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type RequestStatus = 'new' | 'scheduled' | 'in_progress' | 'waiting_parts' | 'done' | 'cancelled';

export interface PublicRequest {
  trackingCode: string;
  status: RequestStatus;
  machineCategory: string;
  machineBrand: string;
  machineModel: string;
  urgency: string;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
  history: { status: RequestStatus; at: string }[];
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

  /** The point behind a Google Maps link; the server follows short links (maps.app.goo.gl) for us. */
  resolveLink(link: string): Observable<{ lat: number; lng: number }> {
    return this.http.post<{ lat: number; lng: number }>(`${this.base}/api/requests/resolve-link`, { link });
  }

  /**
   * Finds a place in Tunisia with OpenStreetMap's Nominatim. Its rules: at most one search per second and
   * no search-as-you-type, so it is only called when the customer asks (button) or leaves the city field.
   */
  geocode(query: string, lang: string, settlement = false): Observable<GeocodeResult[]> {
    const params: Record<string, string> = { q: query, format: 'jsonv2', countrycodes: 'tn', limit: '1', 'accept-language': lang };
    if (settlement) params['featureType'] = 'settlement';
    return this.http.get<GeocodeResult[]>('https://nominatim.openstreetmap.org/search', { params });
  }
}

export interface GeocodeResult {
  lat: string;
  lon: string;
  display_name: string;
  addresstype?: string;
}
