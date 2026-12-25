// The order of the Study list: the best place to go now first. Pure (no DOM, no store); studyOrder.ts asks the campus.

/** Rooms that may have a class or a booking in them: which room a class is in is not published (PRODUCT.md). */
const NOT_FREE = /classroom|\blab$|home room|book|short use only|^unknown$/i;
/** Somewhere to sit, with no table named. */
const NO_TABLE = /(benches|stools|couches|staircase)$/i;
/** Rooms made for a group, by the type the university's map gives them. */
const GROUP = /breakout|meeting room|conversation pod|collaborative/i;
/** Fewer counted seats than this is not worth a walk. */
const MIN_SEATS = 10;

/** What a row of the map's Study Spaces layer (data/places.json `attrs`) is to one person who wants a desk: "poor" may be taken, is for a
 *  group or has no table; so is a place with no row, a treadmill desk. */
export function seatOf(a: Record<string, string | number | null> | undefined): "desk" | "eatery" | "poor" {
  const type = String(a?.NOTES ?? "").trim(), seats = a?.CAPACITY;
  if (!type || NOT_FREE.test(type) || NO_TABLE.test(type) || GROUP.test(type) || /registrar/i.test(String(a!.DEPT)) || (seats != null && +seats < MIN_SEATS)) return "poor";
  return /^food facility/i.test(type) ? "eatery" : "desk";
}

/** minutes: the walk, null when there is none. until: when an open one closes, null when it does not. percent: how full it is by a live
 *  count, null when not known. */
export interface Candidate { seat: ReturnType<typeof seatOf>; state: "open" | "closed" | "unknown"; minutes: number | null; until: Date | null; percent: number | null }

const HOUR = 60;
/** A stay shorter than this is no use, and a longer walk is another campus. */
const MIN_STAY = 10, MAX_WALK = 60;
/** Minutes a full place counts as further away, one that closes as the walk gets there, seats meant for eating (noisy, and wanted at
 *  lunch), and poor ones. These are ours, by feel. */
const FULL = 10, CLOSING = 15, SEAT = { desk: 0, eatery: 5, poor: 20 };

/** Minutes left there once the walk is done. */
const left = (c: Candidate, at: Date) => (c.until ? (c.until.getTime() - at.getTime()) / 60e3 - (c.minutes ?? 0) : Infinity);
/** Open first, then hours not known, then what is closed, closes before a short stay or cannot be walked to. */
const group = (c: Candidate, at: Date) => (c.minutes === null || c.minutes > MAX_WALK || c.state === "closed" || left(c, at) < MIN_STAY ? 2 : c.state === "unknown" ? 1 : 0);
/** Minutes of walk, and what counts as more of them. */
const score = (c: Candidate, at: Date) =>
  (c.minutes ?? Infinity) + ((c.percent ?? 50) / 100) * FULL + (Math.max(0, HOUR - left(c, at)) / HOUR) * CLOSING + SEAT[c.seat];

/** Equal ones stay as they came. */
export function bestFirst<T extends Candidate>(all: T[], at: Date): T[] {
  return all.map((c) => ({ c, g: group(c, at), s: score(c, at) })).sort((a, b) => a.g - b.g || (a.s === b.s ? 0 : a.s - b.s)).map((x) => x.c);
}
