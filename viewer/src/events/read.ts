// Reads a public events feed (feeds.ts): an iCalendar file, The Events Calendar's (a WordPress plugin) JSON, or that of
// the clubs' portal, ClubHub. Only events and places are kept, never people: organizers, attendees, emails and descriptions are dropped. Pure.
// The performing arts season is a web page: shows.ts.

/** What an event gives those who come, by the boxes its host ticked. No source says what kind of credit "Credit" is. */
export type Perk = "food" | "stuff" | "credit";

/** One event on one date. start, end: ms since 1970. allDay: no clock times; end is then the midnight after its last day. */
export interface CampusEvent {
  title: string;
  /** The club or office holding it. */
  host: string;
  start: number;
  end: number;
  allDay?: true;
  /** What its source leaves out. "time": only the day is given, and start to end is that whole day. "end": end = start. */
  missing?: "time" | "end";
  /** As printed ("$22/$17"), "Free", or "" when the page leaves it out; absent from feeds that never give one. */
  price?: string;
  /** Where, as the feed words it; "Online" for a web address, "" when not given. */
  place: string;
  /** Its own page; "" when the feed has none. */
  url: string;
  /** The feed's categories, for search: "Workshop", "Arts", "Off-Campus". */
  tags: string[];
  /** Only from a feed that states them, never guessed from a title or description; absent when it states none. */
  perks?: Perk[];
}

/** When to stop listing an event. With no end given it stays 2 hours, about as long as a show; that guess is never shown. */
export const goneAt = (e: CampusEvent) => (e.missing === "end" ? e.start + 2 * 3600e3 : e.end);

/** Calgary is at UTC-6 all year since 2026. Not read from Intl: browsers with older time zone data still put
 *  America/Edmonton an hour early in winter. */
export const UTC_OFFSET = -6 * 3600e3;

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
// starts only where a word does: from every letter, a long text with no spaces took seconds. Not a lookbehind: older Safari has none
const EMAIL = /(^|[\s@<>(),;:])(?:mailto:)?[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+/gi;
/** One line of plain text at most `max` long: entities read, emails and extra space out. */
export const plain = (s: string, max: number) => s
  .replace(/&(?:#x([\da-f]{1,5})|#(\d{1,6})|(\w+));/gi, (m, hex, dec, name) => (name ? ENTITY[name.toLowerCase()] ?? m : String.fromCodePoint(hex ? parseInt(hex, 16) : +dec)))
  .replace(EMAIL, "$1").replace(/\s+/g, " ").trim().slice(0, max);
/** A web address, or "": links go on the page, so nothing like javascript: may pass. */
export const web = (s: string) => (/^https?:\/\/\S{1,400}$/i.test(s) ? s : "");
/** A web address as the place is a meeting link: the event's own page gives it to those who sign up. */
const placeOf = (s: string) => (/^https?:\/\//i.test(s.trim()) ? "Online" : plain(s, 200));

const unescape = (s: string) => s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));

/** How far zone is from UTC at a moment, ms; Calgary's for a zone Intl does not know ("Mountain Standard Time"). */
function offsetAt(zone: string, at: number): number {
  try { return Date.parse(`${new Date(at).toLocaleString("sv-SE", { timeZone: zone }).replace(" ", "T")}Z`) - at; } catch { return UTC_OFFSET; }
}

/** An iCalendar date or date-time; a time with no Z is its TZID's, else Calgary's. NaN when not understood. */
function icsTime(v: string, zone = ""): number {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?$/.exec(v.trim());
  if (!m) return NaN;
  const [, y, mo, d, h = "0", mi = "0", s = "0", z] = m;
  const wall = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  if (z) return wall;
  if (!zone || /^(America\/Edmonton|Canada\/Mountain)$/.test(zone)) return wall - UTC_OFFSET; // not Intl's, see UTC_OFFSET
  return wall - offsetAt(zone, wall - offsetAt(zone, wall)); // twice: the first may fall across a clock change
}

/** Events of an iCalendar file; throws when it is not one. host: for events that do not name theirs.
 *  shortcut: a repeat rule (RRULE) is not expanded, only its first date reads; no feed had one on 2026-12-11. */
export function readIcs(text: string, host: string): CampusEvent[] {
  if (!text.includes("BEGIN:VCALENDAR")) throw new Error("not an iCalendar file");
  return text.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1).flatMap((block) => {
    const f: Record<string, string> = {}, zone: Record<string, string | undefined> = {}, tags: string[] = [];
    let allDay = false;
    for (const line of block.split("END:VEVENT")[0].split(/\r?\n/)) {
      // parameters may quote a colon: LOCATION;ALTREP="https://...":Room 1
      const m = /^(SUMMARY|DTSTART|DTEND|LOCATION|URL|STATUS|DESCRIPTION|CATEGORIES|X-HOSTS)((?:;[^=:;]+=(?:"[^"]*"|[^:;]*))*):(.*)$/.exec(line);
      if (!m) continue;
      if (m[1] === "CATEGORIES") tags.push(plain(unescape(m[3]), 80));
      else f[m[1]] ??= unescape(m[3]); // the first: an alarm inside the event has its own DESCRIPTION
      zone[m[1]] ??= /;TZID="?([^";]+)/.exec(m[2])?.[1];
      if (m[1] === "DTSTART") allDay = /^\d{8}$/.test(m[3].trim());
    }
    const start = icsTime(f.DTSTART ?? "", zone.DTSTART), end = f.DTEND ? icsTime(f.DTEND, zone.DTEND) : allDay ? start + 864e5 : start, title = plain(f.SUMMARY ?? "", 200);
    // "Busy" is what Google shows of a private entry. TENTATIVE stays: Luma marks every event so
    if (!title || title === "Busy" || f.STATUS === "CANCELLED" || !(end >= start)) return [];
    const url = web(f.URL?.trim() ?? "") || (/https:\/\/(?:luma\.com|lu\.ma)\/[\w-]+/.exec(f.DESCRIPTION ?? "")?.[0] ?? "");
    return [{ title, host: plain(f["X-HOSTS"] ?? "", 120) || host, start, end, ...(allDay && { allDay }), place: placeOf(f.LOCATION ?? ""), url, tags: [...new Set(tags.filter(Boolean))] }];
  });
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** What is read of an event in The Events Calendar's JSON; every field may be missing or odd. */
interface TribeEvent { title?: unknown; url?: unknown; utc_start_date?: unknown; utc_end_date?: unknown; all_day?: unknown; is_virtual?: unknown; venue?: { venue?: unknown } | unknown[]; categories?: { name?: unknown }[] }

/** Events of The Events Calendar's JSON; throws when it is not that. */
export function readTribe(text: string, host: string): CampusEvent[] {
  const { events } = JSON.parse(text) as { events?: TribeEvent[] };
  if (!Array.isArray(events)) throw new Error("no events list");
  const s = str, utc = (v: unknown) => Date.parse(`${s(v).replace(" ", "T")}Z`);
  return events.flatMap((e) => {
    const title = plain(s(e.title), 200), start = utc(e.utc_start_date), last = utc(e.utc_end_date);
    if (!title || !(last >= start)) return [];
    const place = placeOf(s(e.venue && "venue" in e.venue ? e.venue.venue : "")) || (e.is_virtual === true ? "Online" : "");
    // an all-day event ends at 23:59:59 here
    return [{ title, host, start, end: e.all_day === true ? last + 1000 : last, ...(e.all_day === true && { allDay: true as const }), place, url: web(s(e.url)), tags: (e.categories ?? []).map((c) => plain(s(c.name), 80)).filter(Boolean) }];
  });
}

/** What is read of an event in ClubHub's JSON; every field may be missing or odd. */
interface HubEvent { id?: unknown; name?: unknown; organizationName?: unknown; organizationNames?: unknown; location?: unknown; startsOn?: unknown; endsOn?: unknown; theme?: unknown; categoryNames?: unknown; benefitNames?: unknown; status?: unknown; visibility?: unknown }
const PERKS = new Map<unknown, Perk>([["Free Food", "food"], ["Free Stuff", "stuff"], ["Credit", "credit"]]);

/** The approved, public events of ClubHub's JSON; throws when it is not that or none reads. */
export function readHub(text: string, host: string): CampusEvent[] {
  const { value } = JSON.parse(text) as { value?: HubEvent[] };
  if (!Array.isArray(value)) throw new Error("no events list");
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const events = value.flatMap((e) => {
    const title = plain(str(e.name), 200), start = Date.parse(str(e.startsOn)), end = Date.parse(str(e.endsOn));
    if (!title || e.status !== "Approved" || e.visibility !== "Public" || !(end >= start)) return [];
    const perks = list(e.benefitNames).flatMap((b) => PERKS.get(b) ?? []);
    return [{
      title,
      // held by several clubs: the first, as its calendar file gives it, so links shared before still name it
      host: plain(str(list(e.organizationNames)[0]) || str(e.organizationName), 120) || host, start, end, place: placeOf(str(e.location)),
      url: /^\d+$/.test(str(e.id)) ? `https://suuofc.campuslabs.ca/engage/event/${e.id}` : "",
      tags: [...new Set([e.theme, ...list(e.categoryNames)].map((t) => plain(str(t), 80)).filter(Boolean))], ...(perks.length && { perks }),
    }];
  });
  if (!events.length) throw new Error("no events in the list");
  return events;
}
