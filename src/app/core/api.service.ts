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

  /**
   * Address suggestions in Tunisia from Photon (komoot's free search on OpenStreetMap data, made for
   * search-as-you-type; the form waits until typing pauses). Results near `near` come first. Names come in French: Photon has no Arabic.
   */
  suggestAddresses(query: string, lang: 'fr' | 'en', near: { lat: number; lng: number }): Observable<PhotonResponse> {
    return this.http.get<PhotonResponse>('https://photon.komoot.io/api/', {
      params: { q: query, lang, limit: '20', bbox: '7.4,30.2,11.7,37.6', lat: String(near.lat), lon: String(near.lng) },
    });
  }
}

export interface PhotonResponse {
  features: {
    geometry: { coordinates: [number, number] };
    properties: {
      name?: string;
      housenumber?: string;
      street?: string;
      district?: string;
      city?: string;
      county?: string;
      state?: string;
      countrycode?: string;
      osm_key?: string;
    };
  }[];
}
