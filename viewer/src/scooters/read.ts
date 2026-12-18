// Reads the operators' GBFS feeds (feeds.ts) for the Worker's /api/scooters (booking/worker.ts): the vehicles free to unlock
// within RADIUS_M of the campus centre, and what each feed said, so a silent feed is told apart from an empty one.
// Pure apart from fetchScooters. No vehicle id is read: the answer cannot be used to follow a vehicle from one minute to the next.
import { CENTRE, FEEDS, LOST_S, RADIUS_M, STALE_S, TYPES_MS, type Feed, type Operator } from "./feeds.ts";

export type Kind = "scooter" | "e-bike";
/** reported: when the vehicle last reported (s since 1970), null when the feed does not say. range: m of charge left. */
export interface Vehicle { op: Operator; kind: Kind; lat: number; lon: number; range: number | null; reported: number | null }
/** ok: read, and fresh (an empty list is "none listed"); stale: its last_updated is too old, or missing on a list that has vehicles, so none are shown; down: no answer, or none that tells what its vehicles are. */
export type State = "ok" | "stale" | "down";
/** updated: the feed's last_updated (s since 1970), null when it gives none; count: vehicles shown from it. */
export interface FeedState { op: Operator; name: string; site: string; state: State; updated: number | null; count: number }
export interface Scooters { radius: number; feeds: FeedState[]; vehicles: Vehicle[] }

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Metres between two points (haversine). */
export function metres(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180, h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}
/** On or around the campus: within RADIUS_M of its centre (or of `centre`). */
export const onCampus = (lat: number, lon: number, centre = CENTRE, radius = RADIUS_M) => metres(centre, [lat, lon]) <= radius;

/** vehicle_types: type id -> its kind; null for a type that is neither a scooter nor an electric bike (Lime's pedal bike). */
export function readTypes(json: unknown): Map<string, Kind | null> {
  const list = obj(obj(json).data).vehicle_types;
  return new Map((Array.isArray(list) ? list.map(obj) : []).map((t) => {
    const form = String(t.form_factor), power = String(t.propulsion_type);
    return [String(t.vehicle_type_id), /^scooter/.test(form) ? "scooter" : form === "bicycle" && power.startsWith("electric") ? "e-bike" : null] as const;
  }));
}

/** One feed's free_bike_status. `kinds`: its vehicle_types, or null when they could not be read (Lime also names the kind on each vehicle). now: ms. */
export function readBikes(feed: Feed, json: unknown, kinds: Map<string, Kind | null> | null, now: number, centre = CENTRE, radius = RADIUS_M): { state: FeedState; vehicles: Vehicle[] } {
  const types = kinds?.size ? kinds : null, body = obj(json), list = obj(body.data).bikes, updated = num(body.last_updated) || null, s = now / 1000;
  const base = { op: feed.op, name: feed.name, site: feed.site, updated };
  if (!Array.isArray(list)) return { state: { ...base, state: "down", count: 0 }, vehicles: [] };
  // an empty list says nothing about its age (Bird's empty feed gives last_updated 0); a list of vehicles without a fresh time is not trusted
  const old = updated ? s - updated > STALE_S || updated - s > 60 : list.length > 0;
  if (old) return { state: { ...base, state: "stale", count: 0 }, vehicles: [] };
  let untold = 0; // free and near campus, but of a kind nothing names
  const vehicles = list.map(obj).flatMap((b): Vehicle[] => {
    const lat = num(b.lat), lon = num(b.lon), reported = num(b.last_reported) || null, range = num(b.current_range_meters);
    const id = String(b.vehicle_type_id), named = b.vehicle_type === "e-bike" || b.vehicle_type === "scooter" ? b.vehicle_type : undefined;
    const kind = types?.has(id) ? types.get(id) : named; // null: a kind not shown; undefined: not told
    if (lat === null || lon === null || kind === null || b.is_reserved !== false || b.is_disabled !== false) return [];
    if (!onCampus(lat, lon, centre, radius) || (reported && s - reported > LOST_S)) return [];
    if (!kind) return untold++, [];
    return [{ op: feed.op, kind, lat, lon, range: range !== null && range >= 0 ? range : null, reported }];
  });
  // some are there but their kinds could not be read (vehicle_types did not answer): that is not "none listed"
  if (untold && !vehicles.length) return { state: { ...base, state: "down", count: 0 }, vehicles };
  return { state: { ...base, state: "ok", count: vehicles.length }, vehicles };
}

const get = (url: string, fetcher: typeof fetch) =>
  fetcher(url, { headers: { "User-Agent": "campus-map-scooter-reader/1.0" }, signal: AbortSignal.timeout(10e3) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`scooters: ${r.status}`))));

const typed = new Map<Operator, { at: number; types: Promise<Map<string, Kind | null>> }>();
function typesOf(feed: Feed, fetcher: typeof fetch, now: number) {
  let hit = typed.get(feed.op);
  if (!hit || now - hit.at > TYPES_MS) {
    const entry = (hit = { at: now, types: get(feed.types, fetcher).then(readTypes) });
    typed.set(feed.op, entry);
    entry.types.catch(() => typed.get(feed.op) === entry && typed.delete(feed.op)); // a failure is not kept
  }
  return hit.types;
}

/** Both feeds, the vehicles near the campus. A feed that does not answer shows as down; the others still show. */
export async function fetchScooters(fetcher: typeof fetch = fetch, now = Date.now()): Promise<Scooters> {
  const read = await Promise.all(FEEDS.map(async (feed) => {
    const [bikes, kinds] = await Promise.allSettled([get(feed.bikes, fetcher), typesOf(feed, fetcher, now)]);
    if (bikes.status === "rejected") return readBikes(feed, null, null, now);
    return readBikes(feed, bikes.value, kinds.status === "fulfilled" ? kinds.value : null, now);
  }));
  return { radius: RADIUS_M, feeds: read.map((r) => r.state), vehicles: read.flatMap((r) => r.vehicles) };
}
