// My day: what someone typed that they have to be at each week, kept in one localStorage key and nowhere else, and the sums
// about it: what follows what on a day, whether a break is long enough for the walk, and when to leave. Pure, but for save.
import { mins } from "../courses/courses.ts";
import type { Recent } from "../route/start/recent.ts";
import { recall, remember } from "../ui/settings/labels.ts";

/** days: 0 (Sunday) to 6, every week. start, end: "09:05", campus time. place: as recent.ts saves one, found again in today's
 *  data; null while the user has not said where. */
export interface Entry { id: string; days: number[]; start: string; end: string; label: string; place: Recent | null }
export const DAY_KEY = "campusfinder.day";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const text = (v: unknown): v is string => typeof v === "string";
/** One saved entry, or none when it cannot be read; a bad place alone leaves it with none, as the user can pick it again. */
function entry(v: any): Entry[] {
  if (!v || !text(v.id) || !text(v.start) || !text(v.end) || !TIME.test(v.start) || !TIME.test(v.end) || v.start >= v.end || !Array.isArray(v.days)) return [];
  const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => v.days.includes(d));
  const place = text(v.place?.name) && text(v.place.key) ? { name: v.place.name, key: v.place.key } : null;
  return days.length ? [{ id: v.id, days, start: v.start, end: v.end, label: text(v.label) ? v.label : "", place }] : [];
}
/** Saved entries from their JSON; none when it is missing or bad. */
export function readDay(saved = recall(DAY_KEY)): Entry[] {
  try {
    const v: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(v) ? v.flatMap(entry) : [];
  } catch {
    return [];
  }
}
/** False when the browser did not keep them. */
export function saveDay(list: Entry[]) {
  const json = JSON.stringify(list);
  remember(DAY_KEY, json);
  return recall(DAY_KEY) === json;
}

export const nameOf = (e: Entry) => e.label || e.place?.name || "No name";
/** A weekday's entries as they start. */
export const onDay = (list: Entry[], day: number) =>
  list.filter((e) => e.days.includes(day)).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
/** Of a day's entries, the one that ends last: where someone is until they go on. */
const lastOf = (list: Entry[]) => list.reduce<Entry | undefined>((p, e) => (p && p.end >= e.end ? p : e), undefined);

/** The way on to each entry of a day but the first. from: the one before it, or an earlier one that ends later. free: minutes
 *  between them, below 0 when they overlap. */
export const legsOf = (list: Entry[]) => list.slice(1).map((to, i) => {
  const from = lastOf(list.slice(0, i + 1))!;
  return { from, to, free: mins(to.start) - mins(from.end) };
});

/** "50 min", "2 h", "1 h 20 min". */
export const span = (min: number) => (min < 60 ? `${min} min` : [`${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(" "));

/** Whether a break is long enough, in words. walk: its minutes, 0 for the same place, null when not known.
 *  state: "late", "tight" (nothing to spare) or "ok"; none when the walk is not known. */
export function gapSay(free: number, walk: number | null): { say: string; verdict: string; state?: "late" | "tight" | "ok" } {
  const gap = free < 0 ? `Overlaps by ${span(-free)}` : free ? `${span(free)} break` : "No break";
  if (walk === null) return { say: gap, verdict: "" };
  const say = `${gap}, ${walk ? `${walk} min walk` : "same place"}`, late = walk - free;
  if (late > 0) return { say, verdict: free < 0 ? `${span(late)} late if you stay to the end` : `You would be about ${span(late)} late`, state: "late" };
  return late === 0 && walk ? { say, verdict: "Just enough time", state: "tight" } : { say, verdict: walk ? `${span(-late)} to spare` : "", state: "ok" };
}

/** What comes next on a day at `min` minutes past midnight, and where someone is till then: the entry before it that ends last. */
export function nextUp(list: Entry[], min: number): { next: Entry; before?: Entry } | null {
  const i = list.findIndex((e) => mins(e.start) >= min);
  return i < 0 ? null : { next: list[i], before: lastOf(list.slice(0, i)) };
}
/** The minute to leave by for `next`, `walk` minutes away: not before now, nor before what is still on ends. late: by how much that misses it. */
export function leaveBy({ next, before }: { next: Entry; before?: Entry }, walk: number, min: number) {
  const at = Math.max(mins(next.start) - walk, min, before ? mins(before.end) : 0);
  return { at, late: at + walk - mins(next.start) };
}
export const clock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
