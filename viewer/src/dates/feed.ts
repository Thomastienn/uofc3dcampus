// The academic dates the site serves: the Worker's timer reads the Registrar's page a few times a day into its store, and a
// page it cannot read changes nothing, so the last good dates stay with the day they were read.
import built from "../../../data/academic_dates.json" with { type: "json" };
import { calgaryNow } from "../booking/slots.ts";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { Store } from "../events/feeds.ts";
import { writeIcs } from "./ics.ts";
import { isKind } from "./list.ts";
import { PAGE, readDates } from "./read.ts";

const KEY = "academic_dates";
export const DATES = /^\/api\/dates(\.ics)?$/;

/** Whether the timer's run (every 10 minutes) is the dates' turn: about every 6 hours, in place of an events feed, as a run
 *  has time to read one page. 37 runs, not 36, so it is not always the same feeds that wait. */
export const datesDue = (ms: number) => Math.floor(ms / 600e3) % 37 === 0;

/** Reads the page into the store; throws, changing nothing, when it does not answer or its words changed. */
export async function refreshDates(store: Store, fetcher: typeof fetch = fetch, now = calgaryNow()): Promise<void> {
  const r = await fetcher(PAGE, { headers: { "User-Agent": "campus-events-feed-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`academic dates: ${r.status}`);
  await store.put(KEY, JSON.stringify(readDates(await r.text(), now.slice(0, 10))));
}

/** GET /api/dates, and /api/dates.ics?kind= for calendar apps: the later read of the store's copy and the one built in. */
export async function serveDates(url: URL, store: Store | undefined): Promise<Response> {
  const kept = JSON.parse((await store?.get(KEY).catch(() => null)) ?? "null") as AcademicDates | null;
  const dates = kept && kept.formatVersion === built.formatVersion && kept.fetched >= built.fetched ? kept : (built as unknown as AcademicDates);
  const ics = url.pathname.endsWith(".ics"), kind = url.searchParams.get("kind");
  return new Response(ics ? writeIcs(dates, isKind(kind) ? kind : null) : JSON.stringify(dates), {
    headers: { "Content-Type": ics ? "text/calendar; charset=utf-8" : "application/json", "Cache-Control": "public, max-age=3600" },
  });
}
