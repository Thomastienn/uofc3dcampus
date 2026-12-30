// The notices, building hours and student clubs the site serves: a job on GitHub reads the university's pages (scripts/fetch_notices.py) and the
// Worker's timer copies its file into the store about hourly. A copy that fails changes nothing, so the last good one stays.
import type { Store } from "../events/feeds.ts";
import type { NoticesFile } from "./list.ts";

const FILE = "https://raw.githubusercontent.com/Thomastienn/uofc3dcampus/data/notices/notices.json";
const KEY = "notices", CLUBS = "clubs";
/** Characters, well over a file of every building and page (about 220,000 with the clubs, 270,000 around a Clubs Week, Dec 2026). */
const MOST = 700_000;

/** Whether the timer's run (every 10 minutes) also copies the notices: about every hour. */
export const noticesDue = (ms: number) => Math.floor(ms / 600e3) % 6 === 0;

const text = (x: unknown): x is string => typeof x === "string", day = (x: unknown) => text(x) && /^\d{4}-\d\d-\d\d$/.test(x), month = (x: unknown) => text(x) && /^\d{4}-\d\d$/.test(x);
const all = <T>(xs: T[] | undefined, ok: (x: T) => boolean) => Array.isArray(xs) && xs.every((x) => !!x && ok(x));
/** The app takes the hours over its own and shows the links, so a file of another shape, or with no hours, is refused. */
function fits(f: NoticesFile | null): boolean {
  const rows = Object.values(f?.hours?.buildings ?? {});
  return f?.formatVersion === 1 && text(f.hours.updated) && day(f.hours.fetched) && !!rows.length
    && rows.every((r) => all(r, (x) => text(x.place) && text(x.regular) && text(x.weekend) && (x.door === null || text(x.door)) && (x.holiday === undefined || text(x.holiday))))
    && all(f.sources, (s) => text(s.name) && text(s.page) && s.page.startsWith("https://") && day(s.read) && all(s.notices, (n) => text(n.title) && text(n.text) && (n.from === undefined || day(n.from)) && day(n.to) && (n.reopens === undefined || day(n.reopens))))
    && (f.clubs === undefined || (day(f.clubs.read) && month(f.clubs.week) && text(f.clubs.page) && f.clubs.page.startsWith("https://")
      && all(f.clubs.clubs, (c) => text(c.name) && month(c.seen) && [c.place, c.short, c.about].every((x) => x === undefined || text(x)) && (c.page === undefined || (text(c.page) && c.page.startsWith("https://")))
        && (c.kinds === undefined || all(c.kinds, text)) && (c.tables === undefined || all(c.tables, (t) => day(t.day) && Number.isInteger(t.table) && (t.courtyard === undefined || text(t.courtyard)))))));
}

/** Copies the file into the store; throws, changing nothing, when it does not answer or is not what it should be. */
export async function refreshNotices(store: Store, fetcher: typeof fetch = fetch): Promise<void> {
  const r = await fetcher(FILE, { headers: { "User-Agent": "campus-events-feed-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`notices: ${r.status}`);
  const body = await r.text();
  const file = body.length > MOST ? null : JSON.parse(body) as NoticesFile;
  if (!file || !fits(file)) throw new Error("notices: not the file expected");
  const { clubs, ...rest } = file;
  await store.put(KEY, JSON.stringify(rest));
  if (clubs) await store.put(CLUBS, JSON.stringify(clubs));
}

/** GET /api/notices: the store as it is; 503 until the first copy. */
export const serveNotices = (store: Store | undefined) => serve(store, KEY);
/** GET /api/clubs: the same for the clubs. */
export const serveClubs = (store: Store | undefined) => serve(store, CLUBS);
async function serve(store: Store | undefined, key: string): Promise<Response> {
  const body = await store?.get(key).catch(() => null);
  return new Response(body ?? "{}", {
    status: body ? 200 : 503,
    headers: { "Content-Type": "application/json", "Cache-Control": body ? "public, max-age=300" : "no-store" },
  });
}
