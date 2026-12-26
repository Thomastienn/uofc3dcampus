// Which building a class is probably in: a guess, with its odds, from where its course, subject or school met in past
// terms (data/class_buildings.json, scripts/build_class_buildings.py), since the university does not publish it. Known by
// course and kind (its lectures, its labs), never by section. Pure, but for the fetch. Also the other guess on a course's card:
// when it usually meets, for a term whose schedule is not posted (data/course_patterns.json, scripts/build_course_patterns.py).
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { FactSource } from "../campus/facts/sources.ts";
import type { Credit } from "../map/places/amenities.ts";
import { addCredits } from "../ui/store.ts";
import { MAIN, mins, plusDays, seasons, termOrder, weekdays, type Section, type Usual } from "./courses.ts";
import { dayToShow, meeting, type Enrolled } from "./pulse/pulse.ts";

/** One likely place: a building code, or two it is in either of. pct: how often a guess like it was right on past terms, in tens. */
export interface Place { in: string[]; pct: number }
/** at: likeliest first. by: whose past it goes by most: the course's own, else its subject's. That past is weighed with where its subject's
 *  and the campus's other classes of the kind met, so a building can be new to the course. terms, last: how much past of its own the course has.
 *  few: how many classes of other courses it goes by, where that is 5 or fewer. old: the latest term known of its subject, where that
 *  is before 2022; its odds come from guesses made further ahead. */
export interface Guess { at: Place[]; by: "course" | "kind" | "subject" | "school"; terms?: number; last?: string; few?: number; old?: string }
/** tested: by kind, how often each of the odds was right (docs/research/class-schedule.md). captured: the first and last day the past lists were archived. */
export interface Where { credits: Credit[]; captured: [string, string]; tested: Record<string, Record<string, [right: number, of: number]>>; courses: Record<string, Record<string, Guess>> }

/** From here a class is "probably" in a building, below it "maybe": 50% came out right a little under half the time. */
export const LIKELY = 60;
export const KIND: Record<string, string> = { LEC: "Lecture", LAB: "Lab", TUT: "Tutorial", SEM: "Seminar" };

/** The guess for a course's classes of one kind. */
export const guessOf = (w: Where | null, s: Pick<Section, "subject" | "number" | "component">) => w?.courses[`${s.subject} ${s.number}`]?.[s.component];
/** "Scurfield Hall or Mathison Hall". */
export const named = (p: Place, buildings: { id: string; name: string }[]) => p.in.map((id) => buildings.find((b) => b.id === id)?.name ?? id).join(" or ");
/** "30%", or "under 10%" for the best of a bad lot. */
export const odds = (p: Pick<Place, "pct">) => (p.pct ? `${p.pct}%` : "under 10%");

/** The next likeliest places after the best, or what the odds do not say; nothing when the best is all but alone. */
export const rest = ({ at: [best, ...others], by }: Guess, buildings: { id: string; name: string }[]) =>
  by === "school" ? UNTRIED : best.pct < 90 ? `Or ${others.map((p) => `${named(p, buildings)} ${odds(p)}, or `).join("")}elsewhere` : undefined;
export const UNTRIED = "Business lectures go by 2023 and winter 2024 alone, so their odds may be too high.";

const known = (g: Guess) => (g.few ? ` (only ${g.few} known)` : "") + (g.old ? `, the latest in ${g.old}` : "");
/** Why a course's guess says what it does (the test: docs/research/class-schedule.md). */
export const why = (g: Guess, subject: string) => ({
  course: `Guessed from where it met in ${g.terms} past ${g.terms === 1 ? "term" : "terms"}, the latest ${g.last}`,
  kind: `No past room is known for it, so this goes by where other ${subject} classes of this kind met${known(g)}`,
  subject: `No past room is known for it, so this goes by where other ${subject} classes met${known(g)}`,
  school: "Nearly all business lectures met in one of these two buildings from 2023 to winter 2024, the latest term known",
}[g.by] + (g.by === "school" ? ". Tested only two terms ahead." : `, weighed with where ${g.by === "course" ? `other ${subject} classes and ` : ""}other classes of this kind on campus met. The percentage is how often guesses like it were right ${g.old ? "five to six" : "four"} years ahead.`));

export const whereSource = (w: Where, what: string, note: string): FactSource =>
  ({ what, kind: "guess", source: w.credits[0].source, url: w.credits[0].url, date: `archived ${w.captured[0].slice(0, 4)} to ${w.captured[1].slice(0, 4)}`, note });

/** When a course may meet in each of the four terms after the last one posted, soonest first; a season it has no past in has
 *  none. Goes by its lectures, or the first other kind it had. kind, terms: what it is built on. */
export function usualTimes(usual: Usual | undefined, posted: { name: string }[]): { term: string; say: string; pct: number; kind: string; terms: string[] }[] {
  const last = Math.max(...posted.map((t) => termOrder(t.name)));
  return ["Winter", "Spring", "Summer", "Fall"].flatMap((season, i) => {
    const kind = ["LEC", "SEM", "LAB", "TUT"].find((k) => usual?.[k]?.[season]);
    if (!kind || !posted.length) return [];
    const { guess, pct, terms, ties } = usual![kind][season], order = last + 1 + ((i - last - 1) % 4 + 4) % 4;
    const week = guess.split(", ").map((g) => g.split(" ")).map(([days, start]) => `${weekdays(days)} ${start}`).join(", ") + (ties ? `, or ${ties} other ${ties === 1 ? "time" : "times"} as likely` : "");
    return [{ order, term: `${season} ${Math.floor(order / 4)}`, say: week, pct, kind: KIND[kind].toLowerCase(), terms }];
  }).sort((a, b) => a.order - b.order).map(({ order, ...t }) => t);
}
/** Why the usual times say what they do (the test: docs/research/class-schedule.md). */
export const whyUsual = (times: { kind: string; terms: string[] }[]) =>
  `Guessed from its ${[...new Set(times.map((t) => t.kind))].map((k) => `${k}s in ${seasons(times.flatMap((t) => (t.kind === k ? t.terms : [])))}`).join(", and its ")}. The percentage is how often guesses like it were right in a later term the course ran in, raised or lowered by how well guesses for its subject held. Right means one of its sections had exactly those days and start times. Other sections can meet at other times. The test guessed fall and winter terms from the two before them: spring and summer guesses, and guesses from three past terms, use those percentages untested.`;

/** One class that may be in a building on the day shown. on: it is on now. or: the other building it is as likely in. */
export interface Here { s: Enrolled; start: string; end: string; on: boolean; pct: number; or?: string }
/** The classes that may be in building `id`: today's not yet over at `min` minutes past midnight, else the next day's that has any.
 *  On now first, likeliest first; then by start. */
export function classesIn(id: string, w: Where, sections: Enrolled[], a: AcademicDates | null, today: string, min: number): { date: string; list: Here[] } | null {
  const place = (s: Enrolled) => guessOf(w, s)?.at.find((p) => p.in.includes(id));
  const mine = sections.filter((s) => s.location === MAIN && place(s));
  const on = (date: string, from: number) => meeting(mine, a, date).flatMap(({ s, times }) => [...new Map(times.map((m) => [m.start, m])).values()]
    .filter((m) => mins(m.end!) > from)
    .map((m): Here => ({ s, start: m.start!, end: m.end!, on: from >= mins(m.start!), pct: place(s)!.pct, or: place(s)!.in.find((b) => b !== id) })))
    .sort((a, b) => +b.on - +a.on || (a.on ? 0 : a.start.localeCompare(b.start)) || b.pct - a.pct || (b.s.enrolled ?? 0) - (a.s.enrolled ?? 0));
  const left = on(today, min);
  if (left.length) return { date: today, list: left };
  const date = dayToShow(mine, a, plusDays(today, 1));
  return date ? { date, list: on(date, -1) } : null;
}

let file: Promise<Where | null> | undefined;
/** Fetched once; null when the network is down, and tried again on the next open. */
export const loadWhere = () =>
  (file ??= fetch("/class_buildings.json").then((r) => r.json() as Promise<Where>).then((f) => (addCredits(f.credits), f)).catch(() => ((file = undefined), null)));
