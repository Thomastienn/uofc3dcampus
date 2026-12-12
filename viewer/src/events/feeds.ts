// The public calendars /api/events is made of, read on a timer and kept in one Cloudflare KV entry (booking/worker.ts
// scheduled), so visitors never reach a club's site. Adding a club is one line in FEEDS.
// Left out: the university's own calendar (events.ucalgary.ca), as it refuses automated readers.
import { readIcs, readTribe, type CampusEvent } from "./read.ts";

/** host: shown for events that do not name theirs. page: for people. also: words search finds its events by. */
export interface Feed { id: string; host: string; kind: "ics" | "tribe"; url: string; page: string; also?: string }
export const FEEDS: Feed[] = [
  { id: "portal", host: "UCalgary student club", kind: "ics", url: "https://suuofc.campuslabs.ca/engage/events.ics", page: "https://suuofc.campuslabs.ca/engage/events" },
  { id: "su", host: "Students’ Union", kind: "tribe", url: "https://su.ucalgary.ca/wp-json/tribe/events/v1/events?per_page=50", page: "https://su.ucalgary.ca/calendar/", also: "SU" },
  { id: "csus", host: "Computer Science Undergraduate Society", kind: "ics", url: "https://csus.club/events.ics", page: "https://csus.club/events", also: "CSUS CPSC" },
  { id: "cus", host: "Haskayne student clubs", kind: "ics", url: "https://calendar.google.com/calendar/ical/2149d0b17a00c0bfcf932dafbff3eb69ca40e12ccc1bd9c22f277dcb5206bd0c@group.calendar.google.com/public/basic.ics", page: "https://www.haskaynecus.ca/events/", also: "CUS Commerce Undergraduate Society business" },
  { id: "sue", host: "Society of Undergraduates in Economics", kind: "ics", url: "https://api.lu.ma/ics/get?entity=calendar&id=cal-eQaH9dCv9wmES0F", page: "https://luma.com/user/ucalgarysue", also: "SUE" },
  { id: "maker", host: "Schulich Makerspace", kind: "ics", url: "https://schulich.libcal.com/ical_subscribe.php?src=p&cid=7920", page: "https://schulich.libcal.com/calendar", also: "engineering workshop" },
];

/** What /api/events answers: each feed's events not over yet when it was last read (at, ms), by feed id. */
export type FeedStore = Record<string, { at: number; events: CampusEvent[] } | undefined>;
/** The parts of a Cloudflare KV namespace used here; vite.config.ts has one in memory. */
export interface Store { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> }
const KEY = "events";
/** A feed's events kept at most, soonest first, so one odd feed cannot swell the answer. */
const MOST = 500;

/** The timer runs every 10 minutes and reads one feed each time, in turn: each about once an hour, and one parse a run. */
export const feedAt = (ms: number) => FEEDS[Math.floor(ms / 600e3) % FEEDS.length];

/** Reads one feed into the store. Throws, changing nothing, when the store or the feed fails: its last events stay. */
export async function refresh(store: Store, feed: Feed, fetcher: typeof fetch = fetch, now = Date.now()): Promise<void> {
  const r = await fetcher(feed.url, { headers: { "User-Agent": "campus-events-feed-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`${feed.id}: ${r.status}`);
  const events = (feed.kind === "ics" ? readIcs : readTribe)(await r.text(), feed.host)
    .filter((e) => e.end >= now).sort((a, b) => a.start - b.start).slice(0, MOST);
  const old = JSON.parse((await store.get(KEY)) ?? "{}") as FeedStore;
  // only feeds still listed, so one taken out of FEEDS goes away
  const all = Object.fromEntries(FEEDS.map((f) => [f.id, f.id === feed.id ? { at: now, events } : old[f.id]]));
  await store.put(KEY, JSON.stringify(all));
}

/** GET /api/events: the store as it is. No store set up: 503, and never a live read of the feeds. */
export async function serveEvents(store: Store | undefined): Promise<Response> {
  const body = await store?.get(KEY).catch(() => null);
  return new Response(body ?? "{}", {
    status: body ? 200 : 503,
    headers: { "Content-Type": "application/json", "Cache-Control": body ? "public, max-age=300" : "no-store" },
  });
}
