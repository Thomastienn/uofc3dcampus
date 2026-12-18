// What affects getting to the main campus by road now, from the City of Calgary's open data (Socrata, no key, licence
// https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa): current traffic incidents, construction detours and live traffic
// cameras, for the Worker's /api/traffic (booking/worker.ts). The City filters by area; the parsers here do the exact
// circle, drop detours that are over, and keep every column the City gives. Pure except fetchRoads.
import { UTC_OFFSET } from "../events/read.ts";

/** The campus centre and how far from it a road counts as one of the ways in: 3 km takes in Crowchild Trail from Kensington
 *  Road to John Laurie Blvd, 24 Ave, 16 Ave and Shaganappi Trail up to their cameras, and the Foothills campus. Farther out
 *  is the city's traffic, not the trip to campus (Google Maps does that well). */
export const CENTRE = { lat: 51.0776, lon: -114.13 };
export const RADIUS_M = 3000;
/** A detour that starts within this long still shows, so a planned closure tomorrow is known before it is there. */
export const AHEAD = 3 * 864e5;

/** pace: how often the City renews the list, from the dataset's own page (read 2026-12-17). */
export const SOURCES = {
  incidents: { id: "4jah-h97u", what: "Current Traffic Incidents", pace: "The City updates this list about every 10 minutes, and says it may have gaps." },
  detours: { id: "w8zq-79bq", what: "Construction Detours", pace: "The City updates this list twice a day, at 3 a.m. and 3 p.m." },
  cameras: { id: "k7p9-kppz", what: "Traffic Cameras", pace: "The City updates this list of cameras daily." },
} as const;
export type Kind = keyof typeof SOURCES;
export const dataset = (k: Kind) => `https://data.calgary.ca/d/${SOURCES[k].id}`;

/** Where, what the City says of it, and when (ms since 1970). quadrant, count: as the City gives them. */
export interface Incident { what: string; detail: string; lat: number; lon: number; start: number; updated: number; quadrant: string; count: number }
export interface Detour { what: string; detail: string; lat: number; lon: number; start: number; end: number }
/** id: "loc16", the City's picture name; url: its live picture, refreshed by the City; label: "Camera 17". */
export interface Camera { id: string; url: string; name: string; label: string; lat: number; lon: number; quadrant: string }
/** at: when the City was asked (ms); failed: the lists the City did not answer for. */
export interface Roads { at: number; incidents: Incident[]; detours: Detour[]; cameras: Camera[]; failed: Kind[] }

const RAD = Math.PI / 180, EARTH_R = 6371008.8;
/** Metres from the campus centre (flat earth: fine at 3 km). */
export const fromCentre = (lat: number, lon: number) =>
  Math.hypot((lat - CENTRE.lat) * RAD * EARTH_R, (lon - CENTRE.lon) * RAD * EARTH_R * Math.cos(CENTRE.lat * RAD));

const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().replace(/ ¿ /g, " – ") : ""); // the City's file lost its en dashes as ¿
const at = (r: Record<string, unknown>) => {
  const lat = Number(r.latitude), lon = Number(r.longitude);
  return r.latitude && r.longitude && Number.isFinite(lat) && Number.isFinite(lon) && fromCentre(lat, lon) <= RADIUS_M ? { lat, lon } : null;
};
/** Incident times are UTC ("2026-12-15 02:14:59+00:00" or "2026-12-14T22:30:28.000"); detour times are Calgary's wall clock. */
const utc = (s: unknown) => Date.parse(typeof s === "string" ? s.replace(" ", "T") + (/(Z|[+-]\d\d:?\d\d)$/.test(s) ? "" : "Z") : "");
const local = (s: unknown) => Date.parse(typeof s === "string" ? `${s}Z` : "") - UTC_OFFSET;

export function readIncidents(rows: Record<string, unknown>[]): Incident[] {
  return rows.flatMap((r): Incident[] => {
    const p = at(r), start = utc(r.start_dt_utc), what = str(r.incident_info);
    if (!p || !what || Number.isNaN(start)) return [];
    return [{ what, detail: str(r.description), ...p, start, updated: utc(r.modified_dt_utc) || start, quadrant: str(r.quadrant), count: Number(r.count) || 1 }];
  }).sort((a, b) => b.start - a.start);
}

/** Detours that are on now or start within AHEAD; the City keeps old ones in the list. */
export function readDetours(rows: Record<string, unknown>[], now: number): Detour[] {
  return rows.flatMap((r): Detour[] => {
    const p = at(r), start = local(r.start_dt), end = local(r.end_dt), what = str(r.construction_info);
    return p && what && end >= now && start <= now + AHEAD ? [{ what, detail: str(r.description), ...p, start, end }] : [];
  }).sort((a, b) => fromCentre(a.lat, a.lon) - fromCentre(b.lat, b.lon));
}

/** Cameras with a picture on the City's own server only: the address goes into an <img> on our page. */
const PICTURE = /^https:\/\/trafficcam\.calgary\.ca\/(loc\d+)\.jpg$/;
export function readCameras(rows: Record<string, unknown>[]): Camera[] {
  return rows.flatMap((r): Camera[] => {
    const pic = r.camera_url as { url?: unknown; description?: unknown } | undefined, id = typeof pic?.url === "string" ? PICTURE.exec(pic.url)?.[1] : undefined;
    const [lon, lat] = (r.point as { coordinates?: number[] } | undefined)?.coordinates ?? [], name = str(r.camera_location);
    if (!id || !name || !Number.isFinite(lat) || !Number.isFinite(lon) || fromCentre(lat, lon) > RADIUS_M) return [];
    return [{ id, url: pic!.url as string, name, label: str(pic!.description), lat, lon, quadrant: str(r.quadrant) }];
  }).sort((a, b) => fromCentre(a.lat, a.lon) - fromCentre(b.lat, b.lon));
}

/** A box round the circle, for the lists whose `point` is text, which SoQL cannot take a circle of. */
const BOX = (() => {
  const dLat = RADIUS_M / (RAD * EARTH_R), dLon = dLat / Math.cos(CENTRE.lat * RAD);
  return `latitude::number between ${CENTRE.lat - dLat} and ${CENTRE.lat + dLat} and longitude::number between ${CENTRE.lon - dLon} and ${CENTRE.lon + dLon}`;
})();
const WHERE: Record<Kind, string> = {
  incidents: BOX,
  detours: BOX,
  cameras: `within_circle(point, ${CENTRE.lat}, ${CENTRE.lon}, ${RADIUS_M})`,
};

async function rows(kind: Kind, fetcher: typeof fetch): Promise<Record<string, unknown>[]> {
  const q = new URLSearchParams({ $where: WHERE[kind], $limit: "500" });
  const r = await fetcher(`https://data.calgary.ca/resource/${SOURCES[kind].id}.json?${q}`, { headers: { "User-Agent": "campus-map-traffic-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`${kind}: ${r.status}`);
  const body: unknown = await r.json();
  if (!Array.isArray(body)) throw new Error(`${kind}: not a list`);
  return body;
}

/** The three lists. A list the City does not answer for is empty and named in `failed`; all three failing throws. */
export async function fetchRoads(fetcher: typeof fetch = fetch, now = Date.now()): Promise<Roads> {
  const kinds = Object.keys(SOURCES) as Kind[];
  const got = await Promise.allSettled(kinds.map((k) => rows(k, fetcher)));
  const failed = kinds.filter((_, i) => got[i].status === "rejected");
  if (failed.length === kinds.length) throw new Error("the City of Calgary's open data did not answer");
  const list = (k: Kind) => { const g = got[kinds.indexOf(k)]; return g.status === "fulfilled" ? g.value : []; };
  return { at: now, incidents: readIncidents(list("incidents")), detours: readDetours(list("detours"), now), cameras: readCameras(list("cameras")), failed };
}
