// What anyone can drop in to at a place: on now, next, and the days to come, from the pages the Worker read (read.ts). Pure.
import { dayLabel, hhmm } from "../booking/slots.ts";
import { dayIn, readOn, type FactSource } from "../campus/facts/sources.ts";
import { UTC_OFFSET } from "../events/read.ts";
import type { Spot } from "../ui/store.ts";
import type { Page, Recreation, Session } from "./read.ts";
import { sourceOf, URLS, type SourceId } from "./rooms.ts";

/** Active Living's page for students, read by hand: membership, wristbands, and the track's room. */
const STUDENTS = "https://active-living.ucalgary.ca/memberships-drop/ucalgary-students", READ = "2026-12-18";
const WRISTBAND = "Every UCalgary student is a member, through general fees. Get a wristband first, at Client Services (KNA 104) or the Fitness Centre (KNB 155).";
/** Who gets in, as the pages say it. */
const ACCESS: Partial<Record<SourceId, string>> = {
  gyms: WRISTBAND, pool: WRISTBAND,
  track: "Every UCalgary student is a member, through general fees. Bring your Unicard.",
  skating: "Included for most Active Living members and full-time students. Helmets are mandatory for public skating.",
};
const SAYS: Partial<Record<SourceId, string>> = {
  gyms: "UCalgary Active Living: gym schedule", pool: "UCalgary Active Living: pool schedule", track: "UCalgary Active Living: track schedule", skating: "Olympic Oval: recreational skating",
};
/** Days listed on a card. */
const DAYS = 7;

/** A moment as Calgary's "2026-12-17T06:00". */
export const wall = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(0, 16);
/** When a page was read, in words: "read Dec 17, 2026 06:00". */
export const readAt = (ms: number) => `read ${dayIn(wall(ms).slice(0, 10))} ${hhmm(wall(ms))}`;

/** One day of the list: its label ("Today") and times; none on a day the page says is closed. */
export interface Day { date: string; label: string; times: Session[] }
/** A place's drop-in times at a moment. bold, rest: the one line for now; times: what the card calls them; days: what is left of them, the first DAYS days with any. */
export interface DropIns { bold: string; rest: string; times: string; days: Day[]; access: string; page: Page; source: SourceId }

/** The map place of a card that has drop-in times. */
export const dropInPlace = (s: Spot) => ("kind" in s && s.placeId && sourceOf(s.placeId) ? s.placeId : undefined);

/** A place's sessions not over at `at`; undefined when its page did not answer. */
function left(rec: Recreation | null, place: string, at: Date) {
  const source = sourceOf(place), page = source && rec?.[source];
  return page ? { source, page, sessions: page.sessions.filter((s) => s.place === place && s.end > at.getTime()) } : undefined;
}

/** Each activity once, with the last time it ends: the track's lanes are one activity. */
const once = (ss: Session[]) => [...new Map([...ss].sort((a, b) => a.end - b.end).map((s) => [s.what, s])).values()];
const until = (s: Session) => `until ${hhmm(wall(s.end))}`;

/** "Badminton drop-in until 18:00" when something is on at `at`, two at once with a dot between; null with nothing on or no answer. */
export function onNow(rec: Recreation | null, place: string | undefined, at: Date): string | null {
  const on = place ? left(rec, place, at)?.sessions.filter((s) => s.start <= at.getTime()) : undefined;
  return on?.length ? once(on).map((s) => `${s.what} ${until(s)}`).join(" · ") : null;
}

/** Everything a place's card says about drop-in times; undefined when its page did not answer, so the card says nothing. */
export function dropIns(rec: Recreation | null, place: string, at: Date): DropIns | undefined {
  const l = left(rec, place, at);
  if (!l) return undefined;
  const { source, page, sessions } = l, today = wall(at.getTime()).slice(0, 10), dateOf = (s: Session) => wall(s.start).slice(0, 10);
  const dates = [...new Set([...sessions.map(dateOf), ...page.closed.filter((d) => d >= today)])].sort().slice(0, DAYS);
  const times = source === "track" ? "track times" : "drop-in times"; // the page is about the track, not all of the Fitness Centre
  const label = (d: string) => dayLabel(d, today), on = once(sessions.filter((s) => s.start <= at.getTime()));
  // what the line names, and when: what is on, else what starts next
  const named = on.length ? on.map((s) => [s.what, until(s)])
    : once(sessions.filter((s) => s.start === sessions[0].start))
      .map((s) => [s.what.toLowerCase(), `${label(dateOf(s)).replace(/^T(?=oday|omorrow)/, "t")} ${hhmm(wall(s.start))} to ${hhmm(wall(s.end))}`]);
  const [what, when] = named[0] ?? [], line = [when, ...named.slice(1).map((n) => n.join(" "))].join(" · ");
  const [bold, rest] = on.length ? [what, line]
    : page.closed.includes(today) ? ["Closed today", what ? `· Next: ${what} ${line}` : ""]
    : what ? [`Next: ${what}`, line] : [`No more ${times} listed`, ""];
  return { bold, rest, times, days: dates.map((date) => ({ date, label: label(date), times: sessions.filter((s) => dateOf(s) === date) })), access: ACCESS[source]!, page, source };
}

/** The Sources rows of a card that shows drop-in times. */
export const dropInSources = (d: DropIns): FactSource[] => [
  { what: "Drop-in times", kind: "fact", source: SAYS[d.source]!, url: URLS[d.source], date: readAt(d.page.at), ...(d.source !== "pool" && { note: "The page says its times can change." }) },
  { what: "Who can drop in", kind: "fact", source: d.source === "skating" ? "Olympic Oval: recreational skating" : "UCalgary Active Living: students", url: d.source === "skating" ? URLS.skating : STUDENTS, date: readOn(READ) },
];
