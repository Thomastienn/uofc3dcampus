// Hour slots from /api/booking/grid (worker.ts) in Calgary time. Slot times are Calgary wall-clock strings
// "YYYY-MM-DD HH:MM:SS": compared as strings, never parsed with new Date(), as the device may sit in another zone.
// No three.js or React, so it tests under node.
import { CAMPUS_TZ } from "../campus/facts/hours/hours.ts";
import type { Slot } from "./libcal.ts";

export type { Slot };
/** A time already held: a slot, or a booking made in this browser (visitor.ts). */
export type Held = Pick<Slot, "eid" | "start" | "end">;

/** Now on campus (Calgary) as "YYYY-MM-DD HH:MM:SS", wherever the device is. */
export const calgaryNow = (d = new Date()) => d.toLocaleString("sv-SE", { timeZone: CAMPUS_TZ, hourCycle: "h23" });

/** Day d plus n days, both "YYYY-MM-DD" (calendar arithmetic in UTC, so no zone or DST shift moves it). */
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

/** The days the library books: today and the next 6. */
export const week = (now: string) => Array.from({ length: 7 }, (_, i) => addDays(now.slice(0, 10), i));

/** "Today", "Tomorrow", then "Sun, Dec 13". */
export const dayLabel = (d: string, today: string) =>
  d === today ? "Today" : d === addDays(today, 1) ? "Tomorrow"
  : new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** "17:00" of a slot time. */
export const hhmm = (t: string) => t.slice(11, 16);

export type SlotState = "free" | "booked" | "past";
/** A slot that has begun cannot be booked here any more; one inside a booking made here is taken, though the
 *  grid (cached for a minute) may still call it free. */
export function slotState(s: Slot, now: string, mine: Held[] = []): SlotState {
  if (s.start <= now) return "past";
  return !s.free || mine.some((b) => b.eid === s.eid && b.start <= s.start && s.start < b.end) ? "booked" : "free";
}

/** n slots like s in words: "1 h", "2 h"; "30 min", "1 h" for a room on half hours (535). */
export function lengthLabel(s: Slot, n: number) {
  const min = (n * (Date.parse(s.end.replace(" ", "T") + "Z") - Date.parse(s.start.replace(" ", "T") + "Z"))) / 60e3;
  return min < 60 ? `${min} min` : `${min / 60} h`;
}

/** The same item's next hour when it is free too, so a 2 h booking can end at its end; undefined otherwise. */
export const nextFree = (slots: Slot[], s: Slot, now: string, mine: Held[] = []) =>
  slots.find((x) => x.eid === s.eid && x.start === s.end && slotState(x, now, mine) === "free");

/** Item eid's soonest free hour in slots (a free hour not yet begun, nor inside a booking made here); undefined when none. */
export const soonestFree = (slots: Slot[], eid: number, now: string, mine: Held[] = []) =>
  slots.filter((s) => s.eid === eid && slotState(s, now, mine) === "free").sort((a, b) => a.start.localeCompare(b.start))[0];

/** "Free today 18:00", "Next free Mon, Dec 14 10:00", or "No free hour this week" of a week's soonest free hour. */
export const freeLabel = (s: Slot | undefined, now: string) => {
  if (!s) return "No free hour this week";
  const day = s.start.slice(0, 10), today = now.slice(0, 10);
  return day === today ? `Free today ${hhmm(s.start)}` : `Next free ${dayLabel(day, today)} ${hhmm(s.start)}`;
};

/** Item eid's free slots by day, soonest first; days with none left out. */
export function freeByDay(slots: Slot[], eid: number, now: string, mine: Held[] = []): Map<string, Slot[]> {
  const days = new Map<string, Slot[]>();
  for (const s of slots.filter((s) => s.eid === eid && slotState(s, now, mine) === "free").sort((a, b) => a.start.localeCompare(b.start)))
    days.set(s.start.slice(0, 10), [...(days.get(s.start.slice(0, 10)) ?? []), s]);
  return days;
}

/** One day's free slots, those in a row as one: ["11:00–13:00", "14:00–15:00"]. */
export function joined(slots: Slot[]): string[] {
  const runs: { start: string; end: string }[] = [];
  for (const { start, end } of slots) {
    const last = runs[runs.length - 1];
    if (last?.end === start) last.end = end;
    else runs.push({ start, end });
  }
  return runs.map((r) => `${hhmm(r.start)}–${hhmm(r.end)}`);
}

/** From the first to the last whole hour the slots cover on a day, less those begun, in minutes past midnight (1440 at its end); null for none. */
export function hoursOn(slots: Slot[], day: string, now: string): [number, number] | null {
  const left = slots.filter((s) => s.start.startsWith(day) && s.start > now), at = (t: string) => +t.slice(11, 13) * 60 + +t.slice(14, 16);
  return left.length ? [Math.floor(Math.min(...left.map((s) => at(s.start))) / 60) * 60, Math.ceil(Math.max(...left.map((s) => at(s.end) || 1440)) / 60) * 60] : null;
}

export type RoomState = "free" | "booked" | "closed";
/** A room for the rest of today: free when any item has a later hour free, booked when all later hours are taken,
 *  closed when none is left. Not "this hour": on 2026-12-11 at 14:06 and 15:27 Calgary time the grid's first slot
 *  today was 17:00, so the hour under way had no slot to judge by. */
export function roomState(slots: Slot[], eids: number[], now: string): RoomState {
  const left = slots.filter((s) => eids.includes(s.eid) && s.start > now && s.start.slice(0, 10) === now.slice(0, 10));
  return !left.length ? "closed" : left.some((s) => s.free) ? "free" : "booked";
}

/** ms between reads of times on screen (floor tints, a room's panel) while the tab is in view. */
export const REFRESH = 5 * 60e3;

/** Every slot of group gid on `days` days from day `start`; throws when the booking service fails. */
export async function fetchGrid(lid: number, gid: number, start: string, days: number): Promise<Slot[]> {
  const r = await fetch(`/api/booking/grid?lid=${lid}&gid=${gid}&start=${start}&end=${addDays(start, days)}`);
  if (!r.ok) throw new Error(`grid ${r.status}`);
  return ((await r.json()) as { slots: Slot[] }).slots;
}
