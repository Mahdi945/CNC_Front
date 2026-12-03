// Google Maps helpers for the request form and the admin (same rules as CNC_Back/services/geo.js).

export interface Point {
  lat: number;
  lng: number;
}

/** What a map shows: an exact point, or a typed address Google has to look up. */
export type MapTarget = { point: Point } | { query: string };

const NUM = '(-?\\d{1,3}(?:\\.\\d+)?)';
const POINT_PATTERNS = [
  new RegExp(`!3d${NUM}!4d${NUM}`),
  new RegExp(`[?&](?:q|query|ll|sll|destination|daddr|center)=(?:loc:)?${NUM}\\s*,\\s*${NUM}`),
  new RegExp(`/(?:search|place|dir)/${NUM}\\s*,\\s*\\+?${NUM}`),
  new RegExp(`@${NUM},${NUM}`),
];
const PLAIN_COORDS = new RegExp(`^${NUM}\\s*[,;\\s]\\s*${NUM}$`);
const GOOGLE_HOST = /^(www\.|maps\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/;

const valid = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
const round = (n: number) => Math.round(n * 1e6) / 1e6;

function parseUrl(text: string): URL | null {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

/** True for a Google Maps link (long or short form). */
export function isMapsUrl(text: string): boolean {
  const url = parseUrl(text);
  if (!url) return false;
  const host = url.hostname.toLowerCase();
  if (host === 'maps.app.goo.gl') return true;
  if (host === 'goo.gl') return url.pathname.startsWith('/maps');
  if (!GOOGLE_HOST.test(host)) return false;
  return host.startsWith('maps.') || url.pathname.startsWith('/maps');
}

/** What may be typed in the "Google Maps link" field: a Google Maps link or "lat, lng". */
export const isLocationText = (text: string): boolean => (parseUrl(text) ? isMapsUrl(text) : !!parsePoint(text));

/** Reads a point from a Google Maps URL or from "36.7, 10.3". */
export function parsePoint(text: string | null | undefined): Point | null {
  const s = String(text ?? '').trim();
  if (!s) return null;
  const plain = s.match(PLAIN_COORDS);
  if (plain) {
    const [lat, lng] = [Number(plain[1]), Number(plain[2])];
    return valid(lat, lng) ? { lat: round(lat), lng: round(lng) } : null;
  }
  if (!parseUrl(s)) return null;
  let decoded = s;
  try {
    decoded = decodeURIComponent(s);
  } catch {
    /* keep as is */
  }
  for (const rx of POINT_PATTERNS) {
    const m = decoded.match(rx);
    if (m) {
      const [lat, lng] = [Number(m[1]), Number(m[2])];
      if (valid(lat, lng)) return { lat: round(lat), lng: round(lng) };
    }
  }
  return null;
}

/** Typed address -> what Google Maps should look up (always in Tunisia). */
export function addressQuery(address: string, city: string): string {
  const parts = [address, city].map((s) => s.trim()).filter(Boolean);
  return parts.length ? `${parts.join(', ')}, Tunisie` : '';
}

const target = (t: MapTarget) => ('point' in t ? `${t.point.lat},${t.point.lng}` : t.query);

/** Map inside the page (Google's keyless embed, like the contact page). */
export const mapsEmbedUrl = (t: MapTarget, satellite = false) =>
  `https://www.google.com/maps?q=${encodeURIComponent(target(t))}&z=${'point' in t ? 17 : 15}${satellite ? '&t=k' : ''}&output=embed`;
/** Opens the place in Google Maps (the app on phones). */
export const mapsOpenUrl = (t: MapTarget) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target(t))}`;
/** Starts the route to the place in Google Maps. */
export const mapsDirectionsUrl = (t: MapTarget) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target(t))}`;

/** "± 15 m" / "± 2,4 km" */
export function accuracyLabel(metres: number | null | undefined, lang = 'fr'): string {
  if (metres == null) return '';
  return metres < 1000 ? `± ${Math.round(metres)} m` : `± ${(Math.round(metres / 100) / 10).toLocaleString(lang)} km`;
}

/** Rough box around Tunisia (same as the server). */
export const inTunisia = (p: Point) => p.lat >= 30.2 && p.lat <= 37.6 && p.lng >= 7.4 && p.lng <= 11.7;

/** Distance between two points in km (haversine). */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
