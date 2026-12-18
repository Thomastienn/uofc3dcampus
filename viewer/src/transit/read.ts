// /api/transit (booking/worker.ts): Calgary Transit's realtime feeds, read together with the schedule of the trips that cross the map
// (data/transit/trips.json, scripts/fetch_transit.py), as one small JSON for the viewer (live.ts). Pure but for the fetch; the
// Worker caches its answer, so every visitor shares one read of each feed. The app takes only types from here: a value would
// bundle the whole schedule into it.
import schedule from "../../../data/transit/trips.json" with { type: "json" };
import { UTC_OFFSET } from "../events/read.ts";
import { feed, type Alert, type FeedMessage, type StopTimeEvent } from "./realtime.ts";

/** City of Calgary open data, no key; each feed's header time moves about every 30 s. */
export const FEED_URLS = {
  vehicles: "https://data.calgary.ca/download/am7c-qe3u/application%2Foctet-stream",
  trips: "https://data.calgary.ca/download/gs4m-mdc2/application%2Foctet-stream",
  alerts: "https://data.calgary.ca/download/jhgn-ynqj/application%2Foctet-stream",
};
const SOURCE = { name: "Calgary Transit realtime feeds (GTFS-RT), City of Calgary open data", url: "https://data.calgary.ca/d/am7c-qe3u",
  licence: "https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa", schedule: schedule.source };

/** A bus trip on the map within SOON: id, route number ("9", "303": MAX Orange), headsign, GTFS shape; vehicle and fix (its last
 *  GPS [lat, lon], 5 decimals, as of the vehicle feed's time) when a bus reports it; on, off: when it comes onto the map and
 *  leaves it (unix s); its stops on the map as [stop_id, arrival, departure, late]: s behind schedule at leaving (negative
 *  early) where predicted, null where not (the schedule's time, moved by the nearest prediction); ends: the last of them is
 *  the end of the line. */
export interface LiveTrip { id: string; route: string; headsign: string; shape: string; vehicle?: string; fix?: [number, number];
  on: number; off: number; stops: [string, number, number, number | null][]; ends?: true }
/** A service alert that names a bus route or stop on the map; effect: Calgary Transit's data-effect tag ("DETOUR",
 *  "STOP_MOVED", "ACCESSIBILITY_ISSUE"; the feed's own effect field is empty); text: its description without HTML. */
export interface LiveAlert { id: string; effect: string | null; start?: number; end?: number; routes: string[]; stops: string[]; text: string }
/** at: the Worker's clock (unix ms) when read; feeds: each feed's header time (unix s), null when it failed or stood still. */
export interface Transit { at: number; feeds: Record<keyof typeof FEED_URLS, number | null>; source: typeof SOURCE; trips: LiveTrip[]; alerts: LiveAlert[] }

type Row = (string | number)[];
const DAY = 86400, SOON = 3600; // s: trips coming onto the map this soon are sent too (a stop's next departures)
const STOOD = 120; // s: a feed whose time is older than this is taken as down (under live.ts STALE, to fall back on the other feed first)
const SANE = 3600; // s: a prediction further than this from the schedule is the feed's junk
/** The CTrain's route number: its trains stay simulated (life/movers/train.ts). */
const RAIL = "201";
const number = (row: Row) => String(row[0]).split("-")[0];
const TRIPS = new Map(Object.entries(schedule.trips as unknown as Record<string, Row>).filter(([, row]) => number(row) !== RAIL));
const PATTERNS = schedule.patterns as (string | number)[][], ENDS = schedule.ends;
const MAP_ROUTES = new Set([...TRIPS.values()].map(number)), MAP_STOPS = new Set(PATTERNS.flatMap((p) => p.filter((_, i) => i % 2).map(String)));

/** Unix s of the Calgary midnight that starts the day holding ms: where GTFS counts a service day's times from. */
export const serviceDay = (ms: number) => (Math.floor((ms + UTC_OFFSET) / 864e5) * 864e5 - UTC_OFFSET) / 1000;

const WEEKDAY = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
/** The services that run on the day starting at midnight (unix s). */
export function servicesOn(midnight: number) {
  const d = new Date(midnight * 1000 + UTC_OFFSET), ymd = d.toISOString().slice(0, 10).replaceAll("-", "");
  const on = new Set<string>(Object.values(schedule.calendar).filter((c) => c[WEEKDAY[d.getUTCDay()]] === "1" && c.start_date <= ymd && ymd <= c.end_date).map((c) => c.service_id));
  for (const c of schedule.calendar_dates) if (c.date === ymd) on[c.exception_type === "1" ? "add" : "delete"](c.service_id);
  return on;
}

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

function alerts(m: FeedMessage | null, now: number): LiveAlert[] {
  return (m?.entity ?? []).filter((e) => e.alert).map((e) => [e.id, e.alert!] as [string, Alert])
    .filter(([, a]) => a.informed_entity.some((s) => (s.stop_id && MAP_STOPS.has(s.stop_id)) || (s.route_id && MAP_ROUTES.has(s.route_id))))
    .filter(([, a]) => !a.active_period.length || a.active_period.some((p) => (p.start ?? 0) <= now / 1000 && now / 1000 < (p.end ?? Infinity)))
    .map(([id, a]) => {
      const html = a.description_text?.[0]?.text ?? "";
      return { id, effect: html.match(/data-effect="(\w+)"/)?.[1] ?? null, start: a.active_period[0]?.start, end: a.active_period[0]?.end,
        routes: [...new Set(a.informed_entity.flatMap((s) => s.route_id ?? []))], stops: [...new Set(a.informed_entity.flatMap((s) => s.stop_id ?? []))],
        text: plain(html) };
    });
}

/** Seconds a predicted time is behind the scheduled one, or null. The feed stamps evening trips with the next day's date (the
 *  UTC one), so whole days come off; what is then further than SANE is no prediction. */
function behind(e: StopTimeEvent | undefined, sched: number) {
  if (!e?.time) return null;
  const d = e.time - sched, late = d - Math.round(d / DAY) * DAY;
  return Math.abs(late) <= SANE ? late : null;
}

/** The bus trips on the map now or within SOON, from the schedule and the two feeds (null: that feed is down); now: unix ms. */
export function combine(vehicles: FeedMessage | null, updates: FeedMessage | null, now: number): LiveTrip[] {
  const at = now / 1000, days = [-1, 0, 1].map((k) => serviceDay(now + k * 864e5)), running = days.map(servicesOn), out: LiveTrip[] = [];
  const buses = new Map((vehicles?.entity ?? []).flatMap((e) => (e.vehicle?.trip?.trip_id && e.vehicle.position ? [[e.vehicle.trip.trip_id, e.vehicle] as const] : [])));
  const predicted = new Map((updates?.entity ?? []).flatMap((e) => (e.trip_update?.trip?.trip_id ? [[e.trip_update.trip.trip_id, e.trip_update] as const] : [])));
  for (const [id, row] of TRIPS) {
    const bus = buses.get(id), on = row[7] as number, off = on + (row[8] as number);
    // its service day: the one that puts it nearest now, never the prediction's date (see behind)
    let day = 0, away = SOON;
    for (let i = 0; i < days.length; i++) {
      const d = Math.max(days[i] + on - at, at - days[i] - off, 0);
      if (d <= away && (bus || running[i].has(row[4] as string))) (day = days[i]), (away = d);
    }
    if (!day) continue;
    const told = predicted.get(id);
    if (told?.trip?.schedule_relationship === 3) continue; // cancelled
    // without a bus on it, a trip's prediction is its timetable give or take the rounding: the schedule says it plainer
    const live = new Map((bus || !vehicles ? told?.stop_time_update ?? [] : []).map((x) => [x.stop_sequence, x]));
    const s = scheduled(row);
    const ends = !!ENDS[row[6] as number];
    const lates = s.stops.map(([seq, , arr, dep], i) => {
      // at the end of the line the feed's departure is the bus's next trip
      const x = live.get(seq), a = behind(x?.arrival, day + arr), d = a !== null && ends && i === s.stops.length - 1 ? a : behind(x?.departure, day + dep);
      return { arr: a ?? d, dep: d ?? a };
    });
    const near = (i: number) => (lates.slice(i).find((l) => l.dep !== null) ?? lates.slice(0, i).reverse().find((l) => l.dep !== null))?.dep ?? 0;
    const onAt = day + s.on + near(0), offAt = day + s.off + near(s.stops.length);
    if (offAt < at - 60 || onAt > at + SOON) continue;
    const stops = s.stops.flatMap(([seq, stop, arr, dep], i): LiveTrip["stops"] => {
      if (live.get(seq)?.schedule_relationship === 1) return []; // the bus skips it
      const l = lates[i], a = day + arr + (l.arr ?? near(i));
      return [[stop, a, Math.max(a, day + dep + (l.dep ?? near(i))), l.dep]];
    });
    if (s.stops.length && !stops.length) continue; // cut short before it gets here
    const r5 = (n: number) => Math.round(n * 1e5) / 1e5, p = bus?.position;
    out.push({ id, route: number(row), headsign: String(row[1]), shape: String(row[3]), ...(bus?.vehicle?.id && { vehicle: bus.vehicle.id }),
      ...(p && { fix: [r5(p.latitude), r5(p.longitude)] as [number, number] }), on: onAt, off: offAt, stops, ...(ends && { ends: true as const }) });
  }
  return out;
}

/** Reads the three feeds once each (a failed one is null) and answers Transit; throws when it can say nothing of the buses. */
export async function readTransit(fetcher: typeof fetch = fetch, now = Date.now()): Promise<Transit> {
  let others = 0, ours = 0;
  const known = (id: string) => (TRIPS.has(id) ? (ours++, true) : (others++, false));
  const get = (url: string) => fetcher(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const read = (b: ArrayBuffer | null, want: Parameters<typeof feed>[1]) => {
    try {
      const m = b && feed(new Uint8Array(b), want);
      return m && (m.header.timestamp ?? 0) > now / 1000 - STOOD ? m : null;
    } catch {
      return null; // not protobuf
    }
  };
  const [vb, tb, ab] = await Promise.all([get(FEED_URLS.vehicles), get(FEED_URLS.trips), get(FEED_URLS.alerts)]);
  const v = read(vb, known), buses = new Set(v?.entity.map((e) => e.vehicle?.trip?.trip_id));
  // combine uses the predictions of trips with a bus only: the others, over half of the feed's work, stay undecoded
  const t = read(tb, (id, cancelled) => known(id) && (!v || cancelled || buses.has(id))), a = read(ab, known);
  if (!v && !t) throw new Error("no transit feed answered");
  // trip ids change with each new schedule: buses run all over the city and we know none of them, or no service is left to run
  if ((!ours && others > 200) || !servicesOn(serviceDay(now)).size) throw new Error("data/transit is out of date, run scripts/fetch_transit.py");
  return { at: now, feeds: { vehicles: v?.header.timestamp ?? null, trips: t?.header.timestamp ?? null, alerts: a?.header.timestamp ?? null },
    source: SOURCE, trips: combine(v, t, now), alerts: alerts(a, now) };
}
