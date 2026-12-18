// /api/transit (booking/worker.ts): Calgary Transit's realtime feeds, read together with the schedule of the trips that cross the map
// (data/transit/trips.json, scripts/fetch_transit.py), as one small JSON for the viewer's live buses (life/movers/live/).
// Pure but for the fetch; the Worker caches its answer, so every visitor shares one read of each feed.
import schedule from "../../../data/transit/trips.json" with { type: "json" };
import { feed, type Alert, type FeedMessage } from "./realtime.ts";

/** City of Calgary open data, no key; each feed's header time moves about every 30 s. */
export const FEED_URLS = {
  vehicles: "https://data.calgary.ca/download/am7c-qe3u/application%2Foctet-stream",
  trips: "https://data.calgary.ca/download/gs4m-mdc2/application%2Foctet-stream",
  alerts: "https://data.calgary.ca/download/jhgn-ynqj/application%2Foctet-stream",
};
export const SOURCE = { name: "Calgary Transit realtime feeds (GTFS-RT), City of Calgary open data", url: "https://data.calgary.ca/d/am7c-qe3u",
  licence: "https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa", schedule: schedule.source };

/** A trip on the map now: id, route (short name: "9", "MO", "201"), headsign, GTFS shape, vehicle id; fix: its last GPS
 *  [lat, lon] (5 decimals) as of the vehicle feed's time; on, off: when it comes onto the map and leaves it (unix s, the
 *  schedule's time plus the nearest stop's delay); stops on the map as [stop_id, arrival, departure, 1 when predicted
 *  live, 0 when from the schedule]; delay: s late (negative early) at its next stop, null without a prediction. */
export interface LiveTrip { id: string; route: string; headsign: string; shape: string; vehicle?: string; fix?: [number, number];
  on: number; off: number; stops: [string, number, number, 0 | 1][]; delay: number | null }
/** A service alert that names a route or stop on the map; effect: Calgary Transit's data-effect tag ("DETOUR",
 *  "STOP_MOVED", "ACCESSIBILITY_ISSUE"; the feed's own effect field is empty); text: its description without HTML. */
export interface LiveAlert { id: string; effect: string | null; start?: number; end?: number; routes: string[]; stops: string[]; header: string; text: string }
/** at: the Worker's clock (unix ms) when read; feeds: each feed's header time (unix s), null when it failed. */
export interface Transit { at: number; feeds: Record<keyof typeof FEED_URLS, number | null>; source: typeof SOURCE; trips: LiveTrip[]; alerts: LiveAlert[] }

type Row = (string | number)[];
const SOON = 1800; // s: trips coming onto the map this soon are sent too (their next departures)
const TRIPS = schedule.trips as unknown as Record<string, Row>, PATTERNS = schedule.patterns as (string | number)[][];
const ROUTES = schedule.routes as Record<string, string>;
const MAP_ROUTES = new Set(Object.values(ROUTES)), MAP_STOPS = new Set(PATTERNS.flatMap((p) => p.filter((_, i) => i % 2).map(String)));

/** Unix s of noon less 12 h in Calgary on day (YYYY-MM-DD): where GTFS counts a service day's times from. */
export function serviceDay(day: string) {
  const noon = Date.parse(day + "T12:00:00Z");
  const local = new Date(noon).toLocaleString("sv-SE", { timeZone: "America/Edmonton", hourCycle: "h23" });
  return (2 * noon - Date.parse(local.replace(" ", "T") + "Z")) / 1000 - 12 * 3600;
}
const calgaryDay = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "America/Edmonton" });

/** The trip's scheduled stops on the map as [seq, stop_id, arrival, departure] (s of its service day), and its on/off times. */
export function scheduled(row: Row) {
  const pat = PATTERNS[row[6] as number], tIn = row[7] as number, stops: [number, string, number, number][] = [];
  for (let i = 0; i < pat.length / 2; i++) {
    const arr = tIn + (row[9 + 2 * i] as number);
    stops.push([pat[2 * i] as number, String(pat[2 * i + 1]), arr, arr + (row[10 + 2 * i] as number)]);
  }
  return { on: tIn, off: tIn + (row[8] as number), stops };
}

const plain = (html = "") => html.replace(/<li>/g, "• ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ")
  .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

function alerts(m: FeedMessage | null): LiveAlert[] {
  return (m?.entity ?? []).filter((e) => e.alert).map((e) => [e.id, e.alert!] as [string, Alert])
    .filter(([, a]) => a.informed_entity.some((s) => (s.stop_id && MAP_STOPS.has(s.stop_id)) || (s.route_id && MAP_ROUTES.has(s.route_id))))
    .map(([id, a]) => {
      const html = a.description_text?.[0]?.text ?? "";
      return { id, effect: html.match(/data-effect="(\w+)"/)?.[1] ?? null, start: a.active_period[0]?.start, end: a.active_period[0]?.end,
        routes: [...new Set(a.informed_entity.flatMap((s) => s.route_id ?? []))], stops: [...new Set(a.informed_entity.flatMap((s) => s.stop_id ?? []))],
        header: a.header_text?.[0]?.text ?? "", text: plain(html) };
    });
}

/** The live trips on the map from the two feeds; now: unix ms. */
export function combine(vehicles: FeedMessage | null, updates: FeedMessage | null, now: number): LiveTrip[] {
  const fixes = new Map<string, { id?: string; fix: [number, number] }>();
  for (const e of vehicles?.entity ?? []) {
    const v = e.vehicle, id = v?.trip?.trip_id;
    if (!id || !TRIPS[id] || !v?.position) continue;
    const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
    fixes.set(id, { id: v.vehicle?.id, fix: [r5(v.position.latitude), r5(v.position.longitude)] });
  }
  const predicted = new Map((updates?.entity ?? []).flatMap((e) => (e.trip_update?.trip?.trip_id ? [[e.trip_update.trip.trip_id, e.trip_update] as const] : [])));
  const out: LiveTrip[] = [];
  for (const id of new Set([...fixes.keys(), ...[...predicted.keys()].filter((k) => TRIPS[k])])) {
    const row = TRIPS[id], s = scheduled(row), u = predicted.get(id), f = fixes.get(id);
    const live = new Map((u?.stop_time_update ?? []).map((x) => [x.stop_sequence, x]));
    // the service day whose schedule sits nearest the prediction (or now): a trip past midnight belongs to yesterday's
    const first = u?.stop_time_update.find((x) => x.arrival?.time || x.departure?.time), ref = first ? (first.arrival?.time ?? first.departure!.time!) : now / 1000;
    const firstSched = first ? (s.stops.find((x) => x[0] === first.stop_sequence)?.[2] ?? null) : null;
    const today = calgaryDay(now), days = [serviceDay(today), serviceDay(calgaryDay(now - 864e5))];
    const at = (d: number) => Math.abs(d + (firstSched ?? (s.on + s.off) / 2) - ref);
    const day = at(days[0]) <= at(days[1]) ? days[0] : days[1];
    // a stop without a prediction keeps its scheduled time, moved by the delay of the nearest predicted one after it (else before)
    let delay: number | null = null;
    const deltas = s.stops.map(([seq, , arr, dep]) => {
      const x = live.get(seq), t = x?.arrival?.time ?? x?.departure?.time;
      return t ? (x?.arrival?.time ? x.arrival.time - (day + arr) : x!.departure!.time! - (day + dep)) : null;
    });
    const near = (i: number) => deltas.slice(i).find((d) => d !== null) ?? deltas.slice(0, i).reverse().find((d) => d !== null) ?? null;
    const stops = s.stops.map(([seq, stop, arr, dep], i): LiveTrip["stops"][number] => {
      const x = live.get(seq);
      if (x?.arrival?.time || x?.departure?.time) {
        const a = x.arrival?.time ?? x.departure!.time!;
        return [stop, a, Math.max(a, x.departure?.time ?? a), 1];
      }
      const d = near(i) ?? 0;
      return [stop, day + arr + d, day + dep + d, 0];
    });
    if (u) {
      const next = u.stop_time_update.find((x) => (x.arrival?.time ?? x.departure?.time ?? 0) >= now / 1000);
      const sched = next && s.stops.find((x) => x[0] === next.stop_sequence);
      delay = next && sched ? (next.arrival?.time ? next.arrival.time - (day + sched[2]) : next.departure!.time! - (day + sched[3])) : deltas.find((d) => d !== null) ?? null;
    }
    const dOn = near(0) ?? 0, dOff = near(s.stops.length) ?? 0;
    // gone from the map, or not on it within SOON
    if (day + s.off + dOff < now / 1000 - 60 || day + s.on + dOn > now / 1000 + SOON) continue;
    out.push({ id, route: ROUTES[row[0] as string] ?? String(row[0]), headsign: String(row[1]), shape: String(row[3]), ...(f?.id && { vehicle: f.id }),
      ...(f && { fix: f.fix }), on: day + s.on + dOn, off: day + s.off + dOff, stops, delay });
  }
  return out;
}

/** Reads the three feeds once each (a failed one is null) and answers Transit. */
export async function readTransit(fetcher: typeof fetch = fetch, now = Date.now()): Promise<Transit> {
  const get = (url: string) => fetcher(url, { headers: { "User-Agent": "campusfinder (personal, non-commercial)" } })
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`)))).then((b) => feed(new Uint8Array(b))).catch(() => null);
  const [v, t, a] = await Promise.all([get(FEED_URLS.vehicles), get(FEED_URLS.trips), get(FEED_URLS.alerts)]);
  if (!v && !t) throw new Error("no transit feed answered");
  return { at: now, feeds: { vehicles: v?.header.timestamp ?? null, trips: t?.header.timestamp ?? null, alerts: a?.header.timestamp ?? null },
    source: SOURCE, trips: combine(v, t, now), alerts: alerts(a) };
}
