// Cloudflare Worker for /api/booking/*, /api/occupancy (occupancy/read.ts), /api/hours (libraryhours/read.ts),
// /api/gym-exams (gymexams/read.ts), /api/scooters (scooters/read.ts), /api/traffic (traffic/read.ts), /api/transit
// (transit/read.ts) and /api/events with its timer (events/feeds.ts), wrangler.jsonc main; the static site is served as
// assets before it.
// vite.config.ts runs the same handler under `npm run dev` and `vite preview`, so ?dev and phone tests see the same API.
// Never log a request: it carries names, emails and booking ids.
import library from "../../../data/bookable.json" with { type: "json" };
import { feedAt, refresh, serveEvents, type Store } from "../events/feeds.ts";
import { fetchGymExams } from "../gymexams/read.ts";
import { fetchHours } from "../libraryhours/read.ts";
import { fetchOccupancy } from "../occupancy/read.ts";
import { fetchScooters } from "../scooters/read.ts";
import { fetchRoads } from "../traffic/read.ts";
import { readTransit } from "../transit/read.ts";
import { book, grid, LibraryError, type BookRequest } from "./libcal.ts";
import { addDays, calgaryNow } from "./slots.ts";

const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:00$/, ID = /^\d{1,7}$/;
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

/** A booking request as typed by the visitor, checked; a string says what is wrong. */
export function checkBook(b: Record<string, unknown>): BookRequest | string {
  const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  const n = (k: string) => (ID.test(String(b[k])) ? Number(b[k]) : NaN);
  const r = { lid: n("lid"), gid: n("gid"), eid: n("eid"), start: s("start"), end: s("end"), fname: s("fname"), lname: s("lname"), email: s("email") };
  if ([r.lid, r.gid, r.eid].some(Number.isNaN) || !TIME.test(r.start) || !TIME.test(r.end) || r.end <= r.start) return "Pick a room and a time.";
  if (!r.fname || !r.lname || r.fname.length > 60 || r.lname.length > 60) return "Enter your first and last name.";
  if (r.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return "Enter a valid email.";
  return r;
}

/** The library's groups (data/bookable.json): only these reach it, so made-up ids cannot skip the cache below. */
const KNOWN = new Set(library.groups.map((g) => `${g.lid}/${g.gid}`));
const FRESH = 60e3; // ms: free/booked changes as people book
const HOURS = 15 * 60e3; // ms: the library's hours and the gyms' bookings change by the day
const ROADS = 120e3; // ms: the City's incident list moves by the minute, its detours by the day
const TRANSIT = 25e3; // ms: Calgary Transit's realtime feeds move about every 30 s
/** Grid answers by lid/gid/start/end, the occupancy and the scooters, a minute old at most (transit, 25 s; the roads, 2 min; the
 *  hours and gym exams, 15), kept in this Worker instance (the Cache API does nothing on workers.dev). The promise is kept, so
 *  requests that come while a source answers share its one call. */
const memo = new Map<string, { at: number; ttl: number; body: Promise<string> }>();
/** The browser keeps an answer a minute too (`seconds`), so a repeat look costs no Worker request. */
const keep = (body: string, seconds = 60) => new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${seconds}` } });
const minute = (body: string) => keep(body);

function cached(key: string, make: () => Promise<string>, at = Date.now(), ttl = FRESH) {
  for (const [k, v] of memo) if (at - v.at > v.ttl) memo.delete(k);
  let hit = memo.get(key);
  if (!hit) {
    const entry = (hit = { at, ttl, body: make() });
    memo.set(key, entry);
    entry.body.catch(() => memo.get(key) === entry && memo.delete(key)); // a failure is not kept
  }
  return hit.body;
}

/** now: Calgary time (slots.ts calgaryNow), for tests. */
export async function handle(req: Request, fetcher?: typeof fetch, now = calgaryNow()): Promise<Response> {
  const url = new URL(req.url);
  try {
    if (url.pathname === "/api/booking/grid" && req.method === "GET") {
      const q = (k: string) => url.searchParams.get(k) ?? "";
      const [lid, gid, start, end] = ["lid", "gid", "start", "end"].map(q);
      const days = (Date.parse(end) - Date.parse(start)) / 864e5, today = now.slice(0, 10);
      // known groups and the library's bookable week only (a day of slack each side), so the cache keys stay few
      if (!KNOWN.has(`${lid}/${gid}`) || !DATE.test(start) || !DATE.test(end) || !(days > 0 && days <= 8)
        || start < addDays(today, -1) || start > addDays(today, 7)) return json({ error: "bad query" }, 400);
      return minute(await cached(`${lid}/${gid}/${start}/${end}`, async () => JSON.stringify({ slots: await grid(+lid, +gid, start, end, fetcher) })));
    }
    if (url.pathname === "/api/occupancy" && req.method === "GET") {
      const body = await cached("occupancy", async () => JSON.stringify(await fetchOccupancy(fetcher))).catch(() => null);
      return body ? minute(body) : json({ error: "The library's occupancy page did not answer." }, 502);
    }
    if (url.pathname === "/api/traffic" && req.method === "GET") {
      const body = await cached("traffic", async () => JSON.stringify(await fetchRoads(fetcher)), Date.now(), ROADS).catch(() => null);
      return body ? keep(body, 120) : json({ error: "The City of Calgary's traffic data did not answer." }, 502);
    }
    if (url.pathname === "/api/scooters" && req.method === "GET") {
      // the feeds' own ttl is 60 s. `now` is added per request, never cached: the client works out each age from it, not from its own clock
      const body = await cached("scooters", async () => JSON.stringify(await fetchScooters(fetcher))).catch(() => null);
      return body ? json({ ...JSON.parse(body), now: Date.now() }, 200, { "Cache-Control": "no-store" }) : json({ error: "The scooter feeds did not answer." }, 502);
    }
    if (url.pathname === "/api/hours" && req.method === "GET") {
      const body = await cached("hours", async () => JSON.stringify(await fetchHours(fetcher)), Date.now(), HOURS).catch(() => null);
      return body ? keep(body, 5 * 60) : json({ error: "The library's hours did not answer." }, 502);
    }
    if (url.pathname === "/api/transit" && req.method === "GET") {
      const body = await cached("transit", async () => JSON.stringify(await readTransit(fetcher)), Date.now(), TRANSIT).catch(() => null);
      return body ? keep(body, 10) : json({ error: "Calgary Transit's realtime feeds did not answer." }, 502);
    }
    if (url.pathname === "/api/gym-exams" && req.method === "GET") {
      const body = await cached("gym-exams", async () => JSON.stringify(await fetchGymExams(fetcher)), Date.now(), HOURS).catch(() => null);
      return body ? keep(body, 5 * 60) : json({ error: "The gym schedules did not answer." }, 502);
    }
    if (url.pathname === "/api/booking/book" && req.method === "POST") {
      // only this site's pages may book through it
      if (req.headers.get("Origin") !== url.origin) return json({ error: "Booking only works from this site." }, 403);
      const r = checkBook(await req.json().catch(() => ({})));
      if (typeof r === "string") return json({ error: r }, 400);
      const out = await book(r, fetcher);
      // the next grid read shows the new booking taken, not the cached free hour
      if (!("error" in out)) for (const k of memo.keys()) if (k.startsWith(`${r.lid}/${r.gid}/`)) memo.delete(k);
      return json(out, "error" in out ? 409 : 200, { "Cache-Control": "no-store" });
    }
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: e instanceof LibraryError ? e.message : "The library's booking system did not answer. Try its page." }, 502);
  }
}

/** EVENTS: the KV namespace of the events feeds (wrangler.jsonc); without it /api/events answers 503. */
interface Env { EVENTS?: Store }
export default {
  fetch: (req: Request, env: Env) => (new URL(req.url).pathname === "/api/events" ? serveEvents(env.EVENTS) : handle(req)),
  scheduled: (c: { scheduledTime: number }, env: Env) => env.EVENTS && refresh(env.EVENTS, feedAt(c.scheduledTime)),
};
