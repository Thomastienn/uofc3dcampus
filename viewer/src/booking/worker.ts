// Cloudflare Worker for /api/booking/*, /api/occupancy (occupancy/read.ts), /api/hours (libraryhours/read.ts),
// /api/recreation (recreation/read.ts), /api/warnings (warnings/read.ts), /api/closed (map/works/read.ts), /api/seats/<term>/<subject> (courses/seats.ts), and /api/events (events/feeds.ts), /api/dates (dates/feed.ts), /api/notices and /api/clubs (notices/feed.ts) and /api/occupancy/history
// (occupancy/history.ts) with the timer that fills all four, and /api/report (report/receive.ts), /api/notes (notes/keep.ts) and /api/meet/<id> (route/meet/room/room.ts), wrangler.jsonc main; every other
// page of the static site is served as an asset before it, and the app's own page through it (page below).
// vite.config.ts runs the same handler under `npm run dev` and `vite preview`, so ?dev and phone tests see the same API.
// Never log a request: it carries names, emails, student numbers and booking ids.
import library from "../../../data/bookable.json" with { type: "json" };
import { DATES, datesDue, refreshDates, serveDates } from "../dates/feed.ts";
import { feedAt, refresh, serveEvents, type Store } from "../events/feeds.ts";
import { fetchHours } from "../libraryhours/read.ts";
import { isFine, type Ai } from "../notes/judge.ts";
import { isKnown, notes } from "../notes/keep.ts";
import { noticesDue, refreshNotices, serveClubs, serveNotices } from "../notices/feed.ts";
import { record, serveHistory } from "../occupancy/history.ts";
import { fetchOccupancy } from "../occupancy/read.ts";
import { fetchPage } from "../recreation/read.ts";
import { readCard } from "../camera/cardLink.ts";
import { unpack } from "../pages/packs.ts";
import { saysFile, type Says } from "../pages/panelCards.ts";
import { dress, shareCard, type ShareIndex } from "../pages/share.ts";
import { fetchClosed } from "../map/works/read.ts";
import { fetchSeats } from "../courses/seats.ts";
import { SOURCES } from "../recreation/rooms.ts";
import { receive, type Db, type Limit } from "../report/receive.ts";
import { openRoom, type Rooms } from "../route/meet/room/room.ts";
import { fetchCity, fetchFederal } from "../warnings/read.ts";
import { book, grid, LibraryError, type BookRequest } from "./libcal.ts";
import type { LibGroup } from "./match.ts";
import { readAnswers } from "./questions.ts";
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
const KNOWN = new Map((library.groups as LibGroup[]).map((g) => [`${g.lid}/${g.gid}`, g]));
const FRESH = 60e3; // ms: free/booked changes as people book
const HOURS = 15 * 60e3; // ms: the library's hours and the recreation schedules change by the day
const WARNINGS = 10 * 60e3; // ms
const SEATS = 10 * 60e3; // ms: read anew every few hours (scripts/fetch_seats.py)
const CLOSED = 60 * 60e3; // ms: closed areas come and go by the week
/** Grid answers by lid/gid/start/end and the occupancy, a minute old at most (the hours and recreation pages, 15), kept in this Worker instance (the
 *  Cache API does nothing on workers.dev). The promise is kept, so requests that come while the library answers share its one call. */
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
      return minute(await cached(`${lid}/${gid}/${start}/${end}`, async () => JSON.stringify({ slots: await grid(+lid, +gid, start, end, fetcher, KNOWN.get(`${lid}/${gid}`)!.site) })));
    }
    if (url.pathname === "/api/occupancy" && req.method === "GET") {
      const body = await cached("occupancy", async () => JSON.stringify(await fetchOccupancy(fetcher))).catch(() => null);
      return body ? minute(body) : json({ error: "The library's occupancy page did not answer." }, 502);
    }
    if (url.pathname === "/api/hours" && req.method === "GET") {
      const body = await cached("hours", async () => JSON.stringify(await fetchHours(fetcher)), Date.now(), HOURS).catch(() => null);
      return body ? keep(body, 5 * 60) : json({ error: "The library's hours did not answer." }, 502);
    }
    if (url.pathname === "/api/recreation" && req.method === "GET") {
      // each page is kept on its own, so one that fails is null here and asked again next time, and the others stay
      const pages = await Promise.all(SOURCES.map((s) => cached(`recreation/${s}`, async () => JSON.stringify(await fetchPage(s, fetcher)), Date.now(), HOURS).catch(() => "null")));
      return pages.some((p) => p !== "null") ? keep(`{${SOURCES.map((s, i) => `"${s}":${pages[i]}`).join()}}`, 5 * 60) : json({ error: "The recreation schedules did not answer." }, 502);
    }
    if (url.pathname === "/api/warnings" && req.method === "GET") {
      // each source on its own; a failure is kept too, but a minute, so a page that changed is not asked for by every visitor
      const one = (key: string, read: () => Promise<unknown>) => cached(key, async () => JSON.stringify(await read().catch((e) => (console.warn(`${key}: ${e}`), memo.get(key)!.ttl = FRESH, null))), Date.now(), WARNINGS);
      const [federal, city] = await Promise.all([one("warnings/federal", () => fetchFederal(fetcher)), one("warnings/city", () => fetchCity(fetcher))]);
      return federal === "null" && city === "null" ? json({ error: "The weather warnings did not answer." }, 502) : keep(`{"federal":${federal},"city":${city}}`, 5 * 60);
    }
    if (url.pathname === "/api/closed" && req.method === "GET") {
      const body = await cached("closed", async () => JSON.stringify(await fetchClosed(fetcher, calgaryNow().slice(0, 10))), Date.now(), CLOSED).catch(() => null);
      return body ? keep(body, 15 * 60) : json({ error: "The list of closed areas did not answer." }, 502);
    }
    const [, term, subject] = /^\/api\/seats\/(\d{4})\/([A-Z]{2,5})$/.exec(url.pathname) ?? [];
    if (subject && req.method === "GET") {
      const body = await cached(`seats/${term}/${subject}`, async () => JSON.stringify(await fetchSeats(term, subject, fetcher)), Date.now(), SEATS).catch(() => null);
      return body ? keep(body, 5 * 60) : json({ error: "No seats of this subject were read." }, 502);
    }
    if (url.pathname === "/api/booking/book" && req.method === "POST") {
      // only this site's pages may book through it
      if (req.headers.get("Origin") !== url.origin) return json({ error: "Booking only works from this site." }, 403);
      const sent = (await req.json().catch(() => null)) ?? {}, r = checkBook(sent);
      if (typeof r === "string") return json({ error: r }, 400);
      const group = KNOWN.get(`${r.lid}/${r.gid}`);
      if (!group) return json({ error: "Pick a room and a time." }, 400);
      if (group.site || group.form?.redirect) return json({ error: "This room asks you to sign in. Book it on its own page." }, 400);
      const answers = readAnswers(group.form?.questions ?? [], sent.answers);
      if (!answers) return json({ error: "Answer the library's questions for this room." }, 400);
      const out = await book({ ...r, answers }, fetcher);
      // the next grid read shows the new booking taken, not the cached free hour
      if (!("error" in out)) for (const k of memo.keys()) if (k.startsWith(`${r.lid}/${r.gid}/`)) memo.delete(k);
      return json(out, "error" in out ? 409 : 200, { "Cache-Control": "no-store" });
    }
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: e instanceof LibraryError ? e.message : "The library's booking system did not answer. Try its page." }, 502);
  }
}

/** EVENTS: the KV namespace of the events feeds, the academic dates, the notices and the occupancy readings (wrangler.jsonc); without it
 *  /api/events, /api/notices and /api/occupancy/history answer 503, and /api/dates the dates built in. */
interface Env { EVENTS?: Store; REPORTS?: Db; REPORT_LIMIT?: Limit; MEET?: Rooms; MEET_LIMIT?: Limit; NOTE_LIMIT?: Limit; AI?: Ai }
interface Assets { fetch(r: Request | URL): Promise<Response> }

export { MeetRoom } from "../route/meet/room/room.ts"; // wrangler.jsonc durable_objects

let shared: ShareIndex | undefined;
const index = async (req: Request, assets: Assets) => (shared ??= (await (await assets.fetch(new URL("/share.json", req.url))).json()) as ShareIndex);
const says = new Map<string, Says>();
/** The names and lines a link's card needs; none for a link without one, or a file that is not there. */
async function saysOf(search: string, req: Request, assets: Assets): Promise<Says> {
  const file = saysFile(readCard(search));
  if (file && !says.has(file)) await assets.fetch(new URL(`/share/${file}.json`, req.url)).then(async (r) => { if (r.ok) says.set(file, await r.json()); }).catch(() => {});
  return (file && says.get(file)) || {};
}
/** The app's page; for a link to a room, place, building, route, or a card or list of the panel with that thing's name and picture for chats (pages/share.ts).
 *  Anything that goes wrong there leaves the page as it is. */
export async function page(req: Request, assets: Assets): Promise<Response> {
  const res = await assets.fetch(req), { search } = new URL(req.url);
  if (!search || req.method !== "GET" || res.status !== 200) return res;
  try {
    const card = shareCard(search, await index(req, assets), await saysOf(search, req, assets));
    if (!card) return res;
    const headers = new Headers(res.headers);
    headers.delete("ETag"); // it names the page without the card
    headers.delete("Content-Length");
    return new Response(dress(await res.clone().text(), search, card), { headers });
  } catch {
    return res;
  }
}
/** The picture /card/<pack>/<name>.png of a shared link (bake/cards.ts); the site's own for one there is none of. */
export async function cardPicture(url: URL, assets: Assets): Promise<Response> {
  const [, file, name] = /^\/card\/([\w/]+)\/(\w+)\.png$/.exec(url.pathname) ?? [];
  const res = file && (await assets.fetch(new URL(`/cards/${file}.bin`, url)));
  // a missing file may answer with a page
  const png = res && res.ok && !res.headers.get("Content-Type")?.startsWith("text/html") ? unpack(await res.arrayBuffer(), name) : null;
  return png ? new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } }) : Response.redirect(new URL("/og.jpg", url).href, 302);
}
export default {
  fetch: (req: Request, env: Env & { ASSETS?: Assets }) => {
    const url = new URL(req.url), path = url.pathname;
    if (path === "/api/report") return receive(req, env.REPORTS, env.REPORT_LIMIT);
    const known = async (place: string) => !!env.ASSETS && isKnown(place, await index(req, env.ASSETS));
    if (path === "/api/notes") return notes(req, { db: env.REPORTS, limit: env.NOTE_LIMIT, known, fine: (text) => isFine(env.AI, text) });
    if (path.startsWith("/api/meet/")) return openRoom(req, env.MEET, env.MEET_LIMIT);
    if (DATES.test(path)) return serveDates(url, env.EVENTS);
    if (path === "/" && env.ASSETS) return page(req, env.ASSETS);
    if (path.startsWith("/card/") && env.ASSETS) return cardPicture(url, env.ASSETS);
    return path === "/api/events" ? serveEvents(env.EVENTS) : path === "/api/notices" ? serveNotices(env.EVENTS) : path === "/api/clubs" ? serveClubs(env.EVENTS) : path === "/api/occupancy/history" ? serveHistory(env.EVENTS) : handle(req);
  },
  async scheduled(c: { scheduledTime: number }, env: Env) {
    if (!env.EVENTS) return;
    // a page that fails still fails the run, but does not cost the reading nor the notices
    const page = datesDue(c.scheduledTime) ? refreshDates(env.EVENTS) : refresh(env.EVENTS, feedAt(c.scheduledTime));
    const done = await Promise.allSettled([page, noticesDue(c.scheduledTime) && refreshNotices(env.EVENTS)]);
    await record(env.EVENTS, c.scheduledTime);
    for (const d of done) if (d.status === "rejected") throw d.reason;
  },
};
