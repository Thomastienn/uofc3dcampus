// The public calendars /api/events is made of, read on a timer and kept in one Cloudflare KV entry (booking/worker.ts
// scheduled), so visitors never reach a club's site. Adding a club is one line in FEEDS.
// Left out: the university's own calendar (events.ucalgary.ca), as it refuses automated readers.
import { goneAt, readHub, readIcs, readTribe, type CampusEvent } from "./read.ts";
import { readShows } from "./shows.ts";

/** How each kind of feed is read; a reader throws when the text is not its kind. */
const READ = { hub: readHub, ics: readIcs, tribe: readTribe, shows: readShows };
/** host: shown for events that do not name theirs. url: a function where it holds the time of reading, ms. page: for people. also: words search finds its events by.
 *  fit: keeps and tidies each event the feed gives; null drops it. offer: said on the card of a priced event on campus. */
export interface Feed { id: string; host: string; kind: keyof typeof READ; url: string | ((now: number) => string); page: string; also?: string; fit?: (e: CampusEvent) => CampusEvent | null; offer?: { text: string; name: string; url: string; read: string } }

/** Home venues of the Dinos that are not on campus (godinos.com facilities). */
const AWAY_FROM_CAMPUS = /^(Father David Bauer Arena|Flames Community Arenas|MNP Community & Sport Centre|McMahon Stadium)$/i;
/** The Dinos' calendar lists every game across Canada: only those in Calgary stay, and not away ones there
 *  ("... at Mount Royal"). "[W] " and "[L] " before a title are results; a venue of just "Calgary" is not a place. */
export function dinos(e: CampusEvent): CampusEvent | null {
  const title = e.title.replace(/^\[[A-Z]\]\s*/, "").replace(/^University of Calgary\s+/, "Dinos ").replace(/\s{2,}/g, " ");
  const m = /^Calgary(?:,\s*(.+))?$/.exec(e.place);
  if (!m || / at /.test(title)) return null;
  const venue = m[1] ?? "";
  return { ...e, title, place: venue, url: e.url.replace(/&amp;/g, "&"), tags: AWAY_FROM_CAMPUS.test(venue) ? [...e.tags, "Off-Campus"] : e.tags };
}

export const FEEDS: Feed[] = [
  // the owner allowed this address, which the site's robots.txt bars (2026-12-30). Its calendar file (events.ics) stops a month ahead and states no perks.
  { id: "portal", host: "UCalgary student club", kind: "hub", url: (now) => `https://suuofc.campuslabs.ca/engage/api/discovery/event/search?endsAfter=${new Date(now).toISOString()}&orderByField=endsOn&orderByDirection=ascending&take=${MOST}`, page: "https://suuofc.campuslabs.ca/engage/events" },
  { id: "su", host: "Students’ Union", kind: "tribe", url: "https://su.ucalgary.ca/wp-json/tribe/events/v1/events?per_page=50", page: "https://su.ucalgary.ca/calendar/", also: "SU" },
  { id: "csus", host: "Computer Science Undergraduate Society", kind: "ics", url: "https://csus.club/events.ics", page: "https://csus.club/events", also: "CSUS CPSC" },
  { id: "cus", host: "Haskayne student clubs", kind: "ics", url: "https://calendar.google.com/calendar/ical/2149d0b17a00c0bfcf932dafbff3eb69ca40e12ccc1bd9c22f277dcb5206bd0c@group.calendar.google.com/public/basic.ics", page: "https://www.haskaynecus.ca/events/", also: "CUS Commerce Undergraduate Society business" },
  { id: "sue", host: "Society of Undergraduates in Economics", kind: "ics", url: "https://api.lu.ma/ics/get?entity=calendar&id=cal-eQaH9dCv9wmES0F", page: "https://luma.com/user/ucalgarysue", also: "SUE" },
  { id: "maker", host: "Schulich Makerspace", kind: "ics", url: "https://schulich.libcal.com/ical_subscribe.php?src=p&cid=7920", page: "https://schulich.libcal.com/calendar", also: "engineering workshop" },
  { id: "dinos", host: "UCalgary Dinos athletics", kind: "ics", url: "https://godinos.com/calendar.ashx/calendar.ics", page: "https://godinos.com/calendar", also: "Dinos sports game athletics varsity", fit: dinos },
  // shortcut: one season's page. When the next one is out, put its address here (the 2025-26 address leads to this one).
  { id: "arts", host: "School of Creative and Performing Arts", kind: "shows", url: "https://arts.ucalgary.ca/creative-performing-arts/news-and-events/school-events/scpa-2026-27-season", page: "https://arts.ucalgary.ca/creative-performing-arts/news-and-events/school-events/scpa-2026-27-season", also: "SCPA show performance",
    offer: { text: "All UCalgary students can attend most of the school’s shows on campus for free, while seats last.", name: "Claim Your Seat", url: "https://arts.ucalgary.ca/cys", read: "2026-12-18" } },
];

/** What /api/events answers: each feed's events not over yet when it was last read (at, ms), by feed id. */
export type FeedStore = Record<string, { at: number; events: CampusEvent[] } | undefined>;
/** The parts of a Cloudflare KV namespace used here; vite.config.ts has one in memory. */
export interface Store { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> }
const KEY = "events";
/** A feed's events kept at most, soonest first, so one odd feed cannot swell the answer. */
const MOST = 500;

/** The timer runs every 10 minutes and reads one feed each time, in turn, so one parse a run: with 8 feeds, each is read
 *  every 80 minutes. */
export const feedAt = (ms: number) => FEEDS[Math.floor(ms / 600e3) % FEEDS.length];

/** Reads one feed into the store. Throws, changing nothing, when the store or the feed fails: its last events stay. */
export async function refresh(store: Store, feed: Feed, fetcher: typeof fetch = fetch, now = Date.now()): Promise<void> {
  const r = await fetcher(typeof feed.url === "string" ? feed.url : feed.url(now), { headers: { "User-Agent": "campus-events-feed-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`${feed.id}: ${r.status}`);
  const events = READ[feed.kind](await r.text(), feed.host)
    .flatMap((e) => (feed.fit ? feed.fit(e) ?? [] : e))
    .filter((e) => goneAt(e) >= now).sort((a, b) => a.start - b.start).slice(0, MOST);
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
