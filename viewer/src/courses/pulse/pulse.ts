// How busy campus is through a day: the students enrolled in the main campus classes on at each half hour
// (data/enrolment/<term>.json, scripts/fetch_enrolment.py). Enrolment is the source's own number on the day read; the
// sums count students enrolled, not people seen; quiet, steady and busy are our estimate and are shown as one.
import { academicDay, classesOff, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Credit } from "../../map/places/amenities.ts";
import { addCredits } from "../../ui/store.ts";
import { DAY_NO, mins, plusDays, termStart, type Section } from "../courses.ts";

/** enrolled: null where the class search gives no number. capacity: null too for classes taught together, which share their seats. */
export interface Enrolled extends Section { classNbr: string; enrolled: number | null; capacity: number | null }
/** from, to: when the first and the last subject were read. subjects, subjectsOf: how many are in, of how many the term has.
 *  gone: classes the course list has but the class search no longer shows. */
export interface Enrolment { term: string; from: string; to: string; credits: Credit[]; subjects: number; subjectsOf: number; gone: string[]; sections: Enrolled[] }
/** slot: half hours since midnight. on: the sections with a class then, most students first. */
export interface Slot { slot: number; on: Enrolled[]; students: number }

/** "16:30" for slot 33. */
export const clock = (slot: number) => `${Math.floor(slot / 2)}:${slot % 2 ? "30" : "00"}`;

/** The sections that meet on `date`, each with its times that day; none on a holiday or in a term break. */
export const meeting = (sections: Enrolled[], a: AcademicDates | null, date: string) => {
  if (classesOff(academicDay(a, date))) return [];
  const wd = new Date(date + "T00:00Z").getUTCDay();
  return sections.flatMap((s) => {
    const times = s.meetings.filter((m) => m.days?.match(/../g)!.some((d) => DAY_NO[d] === wd) && m.start && m.end && m.from! <= date && date <= m.to!);
    return times.length ? [{ s, times }] : [];
  });
};

/** Today when it has classes, else the next day that does, from the term's first regular day on; null when none is left.
 *  weekdays: look ahead to a weekday only, as a lone Sunday class says nothing about how busy campus will be. */
export function dayToShow(sections: Enrolled[], a: AcademicDates | null, today: string, weekdays = false) {
  if (meeting(sections, a, today).length) return today;
  const start = termStart(sections), end = sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "";
  for (let d = today > start ? today : start; d <= end; d = plusDays(d, 1))
    if (!(weekdays && new Date(d + "T00:00Z").getUTCDay() % 6 === 0) && meeting(sections, a, d).length) return d;
  return null;
}

/** Each half hour from 8:00 to 22:00: the classes on, once per section, and the students enrolled in them. */
export function daySlots(sections: Enrolled[], a: AcademicDates | null, date: string): Slot[] {
  const met = meeting(sections, a, date);
  return Array.from({ length: 28 }, (_, i) => {
    const slot = i + 16, t = slot * 30;
    const on = met.filter((x) => x.times.some((m) => mins(m.start!) < t + 30 && mins(m.end!) > t)).map((x) => x.s);
    return { slot, on: on.sort((x, y) => (y.enrolled ?? 0) - (x.enrolled ?? 0)), students: on.reduce((sum, s) => sum + (s.enrolled ?? 0), 0) };
  });
}

/** The most students enrolled in classes on at once, over every day of the term: what a day is compared with. */
export function termPeak(sections: Enrolled[], a: AcademicDates | null) {
  const dates = sections.flatMap((s) => s.meetings.flatMap((m) => (m.from && m.to ? [m.from, m.to] : []))).sort();
  let peak = 0;
  for (let d = dates[0], end = dates.at(-1)!; d <= end; d = plusDays(d, 1)) peak = Math.max(peak, ...daySlots(sections, a, d).map((x) => x.students));
  return peak;
}

/** shortcut: thirds of the term's peak are made-up cut-offs; replace them once someone has checked real crowds on campus. */
export const LEVELS = ["Quiet", "Steady", "Busy"];
export const level = (students: number, top: number) => (students === 0 ? "No classes" : LEVELS[students < top / 3 ? 0 : students < (top * 2) / 3 ? 1 : 2]);

/** How it is at `now` and when that changes: "Busy now, quieter from 16:00". A change counts once it holds for an hour, as the
 *  level can dip for the half hour between two classes. */
export function outlook(slots: Slot[], now: Slot, top: number): string {
  const rank = (s: Slot | undefined) => (s ? ["No classes", ...LEVELS].indexOf(level(s.students, top)) : 0), at = rank(now);
  const turn = slots.slice(slots.indexOf(now) + 1).find((s, i, rest) => rank(s) !== at && Math.sign(rank(s) - at) === Math.sign(rank(rest[i + 1]) - at));
  return `${level(now.students, top)} now, ${turn ? `${rank(turn) > at ? "busier" : "quieter"} from ${clock(turn.slot)}` : "and for the rest of the day"}`;
}

const files = new Map<string, Promise<Enrolment | null>>();
/** A term's enrolment, fetched once; null when the network is down, and tried again on the next open. */
export function loadEnrolment(term: string): Promise<Enrolment | null> {
  let p = files.get(term);
  if (!p) {
    p = fetch(`/enrolment/${term}.json`).then((r) => r.json() as Promise<Enrolment>).then((f) => (addCredits(f.credits), f)).catch(() => (files.delete(term), null));
    files.set(term, p);
  }
  return p;
}
