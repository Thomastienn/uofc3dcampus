// Public events in the browser: loaded once searched for, the same event from two calendars joined, a repeating one
// listed once, and what a search finds. Pure but for loadEvents; where an event is: place.ts.
import { addDays, dayLabel, hhmm } from "../booking/slots.ts";
import { termScore, words } from "../map/places/query/match.ts";
import { FEEDS, type FeedStore } from "./feeds.ts";
import { exactness, whereIs, type Where } from "./place.ts";
import { goneAt, UTC_OFFSET, type CampusEvent, type Perk } from "./read.ts";

/** An event as listed: feed: FEEDS id; at: when that feed was read; later: its next dates when it repeats, soonest first. */
export interface Listed extends CampusEvent { feed: string; at: number; where: Where; later: Listed[] }

const FRESH = 5 * 60e3; // ms: the same as /api/events tells the browser
let asked: { at: number; store: Promise<FeedStore> } | null = null;
/** The feeds' events; {} when the service is down or not set up, asked again on the next search. */
export function loadEvents(now = Date.now()): Promise<FeedStore> {
  if (!asked || now - asked.at > FRESH) {
    const mine = (asked = { at: now, store: fetch("/api/events").then((r) => (r.ok ? r.json() : Promise.reject(new Error(`events ${r.status}`)))) });
    mine.store = mine.store.catch((e) => (console.warn(e), asked === mine && (asked = null), {}));
  }
  return asked.store;
}

const key = (s: string) => words(s).join(" ");
/** Titles that say the same: equal, one inside the other, or most words shared ("Den Night", "SUE: Den Night"). */
function sameTitle(a: string, b: string): boolean {
  const x = new Set(words(a)), y = new Set(words(b)), both = [...x].filter((w) => y.has(w)).length;
  return both > 0 && (both === Math.min(x.size, y.size) ? both > 1 || x.size === y.size : both / (x.size + y.size - both) >= 0.6);
}
/** Two known places that cannot be one: another building, or another room of it. */
const apart = (a: Where, b: Where) => a.kind === "building" && b.kind === "building" && (a.b !== b.b || (!!a.rooms.length && !!b.rooms.length && a.rooms[0] !== b.rooms[0]));

const DAY = 864e5;
/** The portal lists a repeating event date by date, but ends every date when the last one ends: where that last date is
 *  there too, each ends at that hour within a day of its own start. */
function ownEnds(events: CampusEvent[]): CampusEvent[] {
  const id = (e: CampusEvent) => `${key(e.title)}|${key(e.host)}|${e.end}`, long = (e: CampusEvent) => !e.allDay && e.end - e.start >= DAY;
  const last = new Set(events.filter((e) => !e.allDay && !long(e)).map(id));
  return events.map((e) => (long(e) && last.has(id(e)) ? { ...e, end: e.end - Math.floor((e.end - e.start) / DAY) * DAY } : e));
}

/** Every event not over at `now`, soonest first: one from two calendars once, with the more exact place. */
export function joinFeeds(store: FeedStore, buildings: { id: string; name: string }[], now: number): Listed[] {
  const out: Listed[] = [], at = new Map<number, Listed[]>();
  for (const f of FEEDS) for (const e of ownEnds(store[f.id]?.events ?? [])) {
    if (goneAt(e) <= now && e.start <= now) continue;
    const x: Listed = { ...e, feed: f.id, at: store[f.id]!.at, where: whereIs(e.place, e.tags, buildings), later: [] };
    const same = at.get(e.start) ?? at.set(e.start, []).get(e.start)!;
    // never within one calendar: it lists two events when there are two
    const twin = same.find((y) => y.feed !== x.feed && sameTitle(x.title, y.title) && !apart(x.where, y.where));
    if (!twin) same.push(x), out.push(x);
    else if (exactness(x.where) > exactness(twin.where)) Object.assign(twin, x, { url: x.url || twin.url });
    else twin.url ||= x.url;
  }
  return out.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** A repeating event (same name and host) once, at its next date, the others under `later`. */
export function groupDates(events: Listed[]): Listed[] {
  const first = new Map<string, Listed>();
  for (const e of events) {
    const k = `${key(e.title)}|${key(e.host)}`, f = first.get(k);
    if (f) f.later.push(e);
    else first.set(k, { ...e, later: [] });
  }
  return [...first.values()];
}

/** Another date of e, one of its `later`, as the event listed, with e's others under it. */
export const onDate = (e: Listed, x: Listed): Listed => ({ ...x, later: [{ ...e, later: [] }, ...e.later.filter((y) => y !== x)].sort((a, b) => a.start - b.start) });

/** Calgary's clock at ms as "YYYY-MM-DD HH:MM:SS" (booking/slots.ts reads it). */
const wall = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(0, 19).replace("T", " ");
export const dayOf = (ms: number) => wall(ms).slice(0, 10);
/** With no end given: likely on. With no time given: never said to be. */
export const isOn = (e: CampusEvent, now: number) => e.missing !== "time" && e.start <= now && now < goneAt(e);
/** Some of it is today, in Calgary. */
export const isToday = (e: CampusEvent, now: number) => dayOf(e.start) <= dayOf(now) && dayOf(Math.max(e.start, e.end - 1)) >= dayOf(now);

/** "On now until 17:00", "Today 17:00–18:00", "Sat, Dec 12 09:00", "Mon, Feb 1, 2027, all day", "Today, time not given". */
export function timeText(e: CampusEvent, now: number): string {
  const today = dayOf(now), first = dayOf(e.start), last = dayOf(Math.max(e.start, e.end - 1));
  const day = (d: string) => dayLabel(d, today) + (d.slice(0, 4) === today.slice(0, 4) || d === addDays(today, 1) ? "" : `, ${d.slice(0, 4)}`);
  const from = hhmm(wall(e.start)), to = hhmm(wall(e.end));
  if (e.missing === "time") return `${day(first)}, time not given`;
  if (e.missing === "end" && isOn(e, now)) return `Started ${from}, end not given`;
  if (e.allDay) return last === first ? `${day(first)}, all day` : isOn(e, now) ? `On now, last day ${day(last)}` : `${day(first)} to ${day(last)}`;
  // past midnight but under 12 h is still that evening
  const short = last === first || e.end - e.start < 12 * 3600e3;
  // over days or months it has hours of its own that no calendar gives, so not "on now"
  if (isOn(e, now)) return short ? `On now until ${to}` : `Until ${day(last)} ${to}`;
  return `${day(first)} ${from}${e.end === e.start ? "" : short ? `–${to}` : ` to ${day(last)} ${to}`}`;
}

/** Words that ask for events as such, and for when; with no other word they list every event. */
const ASK = new Set(["event", "events", "happening", "happenings"]), NOW = new Set(["now"]), TODAY = new Set(["today", "tonight"]);
const FILL = new Set(["what", "whats", "s", "is", "on", "at", "in", "the", "near", "club", "clubs", "campus"]);
/** Rows listed when a search asks for events and says no more, as the Events card has them all, and under a search that did not ask for them. */
const MOST = 50, FEW = 3;

/** Priced free, or with the word in its own title or categories ("Film night – Free"); most feeds give no price, so
 *  whether others are free is unknown. */
const isFree = (e: CampusEvent) => e.price === "Free" || words([e.title, ...e.tags].join(" ")).includes("free");

/** What a perk is called, as its feed prints it. */
export const PERKS: Record<Perk, string> = { food: "Free food", stuff: "Free stuff", credit: "Credit" };
/** After "free", the words that ask for a perk: "free pizza" lists what has free food, as no feed says which food. */
const TREATS: Partial<Record<Perk, Set<string>>> = {
  food: new Set(["food", "pizza", "snack", "snacks", "breakfast", "lunch", "dinner", "meal", "meals"]),
  stuff: new Set(["stuff", "swag", "merch", "giveaway", "giveaways"]),
};

/** Events for q, on now first (the soonest over on top), then the soonest. asked: q is about events, so they list first.
 *  top: they list first though q may mean places too ("free food"), so only a few do, and none takes the place of a guess. more: how many matched but are not in hits. */
export function findEvents(events: Listed[], q: string, now: number): { hits: Listed[]; more: number; asked: boolean; top: boolean } {
  const ws = words(q), ask = ws.some((w) => ASK.has(w)), when = ws.filter((w) => NOW.has(w) || TODAY.has(w));
  const free = ws.includes("free");
  const terms = ws.filter((w) => w !== "free" && !ASK.has(w) && !NOW.has(w) && !TODAY.has(w) && !FILL.has(w));
  const perk = free ? (Object.keys(TREATS) as Perk[]).find((p) => terms.some((w) => TREATS[p]!.has(w))) : undefined;
  const others = perk && terms.filter((w) => !TREATS[perk]!.has(w));
  const asked = ask || ((free || when.length > 0) && !terms.length);
  // a letter or two finds rooms and buildings, not every event with such a word
  if (!asked && (!terms.length || terms.join("").length < 3)) return { hits: [], more: 0, asked, top: false };
  const found = groupDates(events.filter((e) => {
    if ((asked || perk) && when.length && !(when.some((w) => NOW.has(w)) ? isOn(e, now) : isToday(e, now))) return false;
    const treat = !!perk && !!e.perks?.includes(perk);
    if (free && !treat && !isFree(e)) return false;
    const all = words([e.title, e.host, e.place, ...e.tags, FEEDS.find((f) => f.id === e.feed)?.also ?? ""].join(" "));
    // run-together and short names ("compsci", "machall", "akcse") only in a club's or place's: over a whole title "math" is in "Martial Arts | Training"
    const names = [words(e.host), words(e.place)];
    return (treat ? others! : terms).every((t) => all.some((w) => w === t || (t.length > 1 && w.startsWith(t))) || names.some((n) => termScore(t, n) > 0));
  })).sort((a, b) => +isOn(b, now) - +isOn(a, now) || (isOn(a, now) ? goneAt(a) - goneAt(b) : a.start - b.start));
  const hits = found.slice(0, !asked ? FEW : terms.length || when.length || free ? undefined : MOST);
  return { hits, more: found.length - hits.length, asked, top: !!perk && hits.length > 0 };
}

/** The place in a few words for a row: as typed, "Off campus" told where known. */
export const placeText = (e: Listed) => (e.where.kind === "none" ? e.place || "Place not given" : e.where.kind === "online" ? "Online" : e.where.kind === "other" && e.where.off ? `Off campus: ${e.place}` : e.place);
