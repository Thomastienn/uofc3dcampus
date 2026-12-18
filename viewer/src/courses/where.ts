// Which building a class is probably in: a guess from where its course, or for business lectures its school, met in past
// terms (data/class_buildings.json, scripts/build_class_buildings.py), since the university does not publish it. Known by
// course and kind (its lectures, its labs), never by section. Pure, but for the fetch.
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { FactSource } from "../campus/facts/sources.ts";
import type { Credit } from "../map/places/amenities.ts";
import { addCredits } from "../ui/store.ts";
import { MAIN, mins, plusDays, type Section } from "./courses.ts";
import { dayToShow, meeting, type Enrolled } from "./pulse.ts";

/** in: one building code, or two it is in either of. terms: how many past terms say so; last: the latest ("Fall 2023"), none when the course had none. */
export interface Guess { in: string[]; terms: number; last?: string }
/** tested: by kind (TUT counts seminars too), how many guesses on past terms were right. captured: the first and last day the past lists were archived. */
export interface Where { credits: Credit[]; captured: [string, string]; tested: Record<string, { right: number; of: number }>; courses: Record<string, Record<string, Guess>> }

export const KIND: Record<string, string> = { LEC: "Lecture", LAB: "Lab", TUT: "Tutorial", SEM: "Seminar" };

/** The guess for a course's classes of one kind. */
export const guessOf = (w: Where | null, s: Pick<Section, "subject" | "number" | "component">) => w?.courses[`${s.subject} ${s.number}`]?.[s.component];
/** "Scurfield Hall or Mathison Hall". */
export const named = (g: Guess, buildings: { id: string; name: string }[]) => g.in.map((id) => buildings.find((b) => b.id === id)?.name ?? id).join(" or ");

/** How good the guesses of a kind are, in words. */
const tested = (w: Where, kind: string) => {
  const t = w.tested[kind === "SEM" ? "TUT" : kind];
  return `Guesses like this were right about ${Math.floor((t.right / t.of) * 10)} times in 10 on past terms`;
};

/** Why a course's guess says what it does. Business lectures have two buildings, and a test of their own (docs/research/class-schedule.md). */
export const why = (w: Where, kind: string, g: Guess) =>
  g.in.length > 1 ? "Nearly all business lectures met in one of these two buildings in 2023, the latest year known"
    : `It met there in ${g.terms} past terms, the latest ${g.last}. ${tested(w, kind)}`;

export const whereSource = (w: Where, what: string, note: string): FactSource =>
  ({ what, kind: "guess", source: w.credits[0].source, url: w.credits[0].url, date: `archived ${w.captured[0].slice(0, 4)} to ${w.captured[1].slice(0, 4)}`, note });

/** One class in a building on the day shown. on: it is on now. or: the other building it may be in. */
export interface Here { s: Enrolled; start: string; end: string; on: boolean; or?: string }
/** The classes probably in building `id`, by start: today's not yet over at `min` minutes past midnight, else the next day's that has any. */
export function classesIn(id: string, w: Where, sections: Enrolled[], a: AcademicDates | null, today: string, min: number): { date: string; list: Here[] } | null {
  const mine = sections.filter((s) => s.location === MAIN && guessOf(w, s)?.in.includes(id));
  const on = (date: string, from: number) => meeting(mine, a, date).flatMap(({ s, times }) => [...new Map(times.map((m) => [m.start, m])).values()]
    .filter((m) => mins(m.end!) > from)
    .map((m): Here => ({ s, start: m.start!, end: m.end!, on: from >= mins(m.start!), or: guessOf(w, s)!.in.find((b) => b !== id) })))
    .sort((a, b) => a.start.localeCompare(b.start) || (b.s.enrolled ?? 0) - (a.s.enrolled ?? 0));
  const left = on(today, min);
  if (left.length) return { date: today, list: left };
  const date = dayToShow(mine, a, plusDays(today, 1));
  return date ? { date, list: on(date, -1) } : null;
}

let file: Promise<Where | null> | undefined;
/** Fetched once; null when the network is down, and tried again on the next open. */
export const loadWhere = () =>
  (file ??= fetch("/class_buildings.json").then((r) => r.json() as Promise<Where>).then((f) => (addCredits(f.credits), f)).catch(() => ((file = undefined), null)));
