// How busy each building and hall probably is, half hour by half hour (data/busy/<term>.json, scripts/build_busy.py): our guess from the
// class timetable, and from where people eat and sit between classes, as nobody counts them there. This works out which half hour is shown and what the guess says of it.
import { academicDay, classesOff, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import { campusClock, campusIso } from "../../campus/facts/hours/hours.ts";
import { readOn, type FactSource } from "../../campus/facts/sources.ts";
import type { Credit } from "../../map/places/amenities.ts";
import { fullness, isLive } from "../../occupancy/areas.ts";
import type { Occupancy } from "../../occupancy/read.ts";
import { addCredits } from "../../ui/store.ts";
import { loadCourses, plusDays, type Term } from "../courses.ts";
import type { Time } from "./live.ts";
import { HALVES, OPENS } from "./pulse.ts";

/** Monday to Friday: a digit per half hour from 8:00 to 22:00, ninths of the place's own busiest time. */
type Days = string[];
/** Of past terms guessed the same way: the share of half hours with the right level, two levels off, and right by always saying the place's commonest. */
export interface Score { right: number; off: number; same: number }
/** peaks: each weekday's half hour with most students in class, from midnight. odds: how often such a guess was right, in tens (8 is 80%), 0 where few classes meet, as it was not tested there.
 *  halls: `wide` 3 where most people pass; at: x, z, x, z... on floors[floor]. */
export interface Busy {
  formatVersion: 1; term: string; from: string; to: string; made: string; credits: (Credit & { read: string })[]; peaks: number[];
  tested: { terms: string[]; halls: Score; buildings: Score };
  buildings: Record<string, { days: Days; odds: Days }>;
  floors: string[];
  halls: { floor: number; wide: number; at: number[]; days: Days }[];
}
/** The half hour shown, from midnight. live: it is the one now. now: the one now, null when another day is shown. row: rowOf(date). */
export interface When extends Time { live: boolean; now: number | null; row: number | undefined }

/** Which of a place's days goes for a date: Monday 0 to Friday 4; -1 with no classes, when all is quiet, or on a weekend, when nearly
 *  none meet and Wi-Fi counts on this campus had a quarter of a Tuesday's people (docs/research/busy.md); undefined where the timetable
 *  says nothing: final exams, and a term this file is not of. Block Week is quiet: 13% of the term's peak in January 2027. */
function rowOf(b: Busy, a: AcademicDates | null, date: string): number | undefined {
  const day = academicDay(a, date), wd = new Date(date + "T00:00Z").getUTCDay();
  if (classesOff(day)) return -1;
  if (b.from <= date && date <= b.to) return wd > 5 ? -1 : wd - 1;
  return day.kind === "between" ? -1 : undefined;
}
/** A place's digits that day, one for each half hour. */
export const barsOf = (days: Days, row = -1) => [...(days[row] ?? "0".repeat(HALVES))].map(Number);
/** 0 quiet, 1 steady, 2 busy (pulse.ts LEVELS). */
export const levelOf = (digit: number) => Math.min(2, Math.floor(digit / 3));
/** The level then, quiet in the night; undefined where nothing is known. */
export const levelAt = (days: Days, { row, slot }: Pick<When, "row" | "slot">) => (row === undefined ? undefined : levelOf(barsOf(days, row)[slot - OPENS] ?? 0));

/** Each building's level then. counted: TFDL's by its own count, in place of the guess. */
export function levelsAt(b: Busy, when: When, counted?: number): Record<string, number> {
  const guessed = Object.entries(b.buildings).flatMap(([id, { days }]) => { const level = levelAt(days, when); return level === undefined ? [] : [[id, level]]; });
  return { ...Object.fromEntries(guessed), ...(counted !== undefined && { TFDL: counted }) };
}
/** TFDL's level by the library's live count: thirds of full, not of its busiest time, which is not known yet; undefined without a fresh count. */
export function countedLevel(o: Occupancy | null, now?: number): number | undefined {
  const full = isLive(o, now) ? fullness(o.rows) : NaN;
  return Number.isNaN(full) ? undefined : levelOf((full * 9) / 100);
}

/** What a building's card shows: the day's bars; of those the one now, -1 on another day and in the night, the busiest, and `i`, the one
 *  said in words: picked, else now, else the busiest. */
export function barsAt(days: Days, { row, slot, live, now: at }: When) {
  const bars = barsOf(days, row), now = at !== null && bars[at - OPENS] !== undefined ? at - OPENS : -1, peak = bars.indexOf(Math.max(...bars));
  return { bars, now, peak, i: live ? (now < 0 ? peak : now) : slot - OPENS };
}

/** The half hour the map shows: the picked one, else now. */
export function whenAt(b: Busy, a: AcademicDates | null, now: Date, picked?: Time | null): When {
  const today = { date: campusIso(now).slice(0, 10), slot: Math.floor(campusClock(now).min / 30) }, { date, slot } = picked ?? today;
  return { date, slot, live: !picked, now: date === today.date ? today.slot : null, row: rowOf(b, a, date) };
}

/** The time to show with a guess loaded for `held.date`: what is picked on that day, or, while another day's guess is on its way, the time it was loaded with. */
export const timeFor = (held: { date: string; time: Time | null }, date: string, picked: Time | null) => (held.date === date ? picked : held.time);

/** The first weekday with classes from `today` on, at its busiest; null when the term has none left. */
export function nextClasses(b: Busy, a: AcademicDates | null, today: string): Time | null {
  for (let d = today > b.from ? today : b.from; d <= b.to; d = plusDays(d, 1)) {
    const row = rowOf(b, a, d)!;
    if (row >= 0) return { date: d, slot: b.peaks[row] };
  }
  return null;
}

/** Whether the panel can show `date`, as an old link's may be over or past the end: from today to the last day a guess is for (lastBusy),
 *  or to the next class day where that is later or there is no guess. */
export const shows = (date: string, today: string, last = today, next = today) => today <= date && (date <= last || date <= next);

/** A day picked: at the time already picked, else at that weekday's busiest, or noon where it has none. */
export const onDay = (b: Busy, a: AcademicDates | null, date: string, slot?: number): Time => ({ date, slot: slot ?? b.peaks[rowOf(b, a, date) ?? -1] ?? 24 });

const inTen = (share: number) => `${Math.round(share * 10)} in 10`;
/** How the guess is made and how good it is; of building `id`, that it was not tested where few classes meet. */
export const guessWhy = ({ tested: { terms, buildings, halls }, buildings: all }: Busy, id?: string) =>
  `Worked out from class times and sizes, where such courses met before, and where people between classes can eat or sit. Nobody counts people here, so how many come, stay and eat is assumed. ` + (id && all[id]?.odds.every((d) => !+d) ? "Few classes meet in this building, so past terms cannot test the guess here." : `With the real rooms of ${terms.join(" and ")} in place of guessed ones, the level was the same ${inTen(buildings.right)} times for buildings and ${inTen(halls.right)} for halls.`);
export const busySource = (b: Busy, id: string): FactSource => ({ what: "How busy it is", kind: "guess", source: b.credits[0].source, url: b.credits[0].url, date: readOn(b.credits[0].read), note: guessWhy(b, id) });

const withGuess = (terms: Term[]) => terms.filter((t) => t.busy);
/** The term whose guess a date goes by: the first whose classes are not over by then, else the last there is. terms: the index's. */
export const busyTerm = (terms: Term[], date: string): Term | undefined => withGuess(terms).find((t) => t.busy! >= date) ?? withGuess(terms).at(-1);
/** The term whose enrolment the panel needs for a date, when that is not `near`, the one on now or next: undefined then, and for a day before its classes. */
export function otherTerm(terms: Term[], date: string, near: string): string | undefined {
  const t = busyTerm(terms, date);
  return t?.enrolment && t.id !== near && t.from <= date ? t.id : undefined;
}
/** The last day any guess is for. */
export const lastBusy = (terms: Term[]) => withGuess(terms).at(-1)?.busy;

const files = new Map<string, Promise<Busy | null>>();
/** The guess for a date, each term's fetched once; null when the network is down, and tried again on the next open. */
export async function loadBusy(date: string): Promise<Busy | null> {
  const id = busyTerm((await loadCourses())?.terms ?? [], date)?.id;
  if (!id) return null;
  let p = files.get(id);
  if (!p) {
    p = fetch(`/busy/${id}.json`).then((r) => r.json() as Promise<Busy>).then((f) => (addCredits(f.credits), f)).catch(() => (files.delete(id), null));
    files.set(id, p);
  }
  return p;
}
