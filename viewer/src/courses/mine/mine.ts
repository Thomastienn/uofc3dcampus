// The classes someone has, saved on their device only: never sent, shared or put in a link. When each meets is read from today's public
// schedule each time, so a time the university moves moves here too. Which days, what is next and which walks are too short: below, pure.
import { academicDay, offSay, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import { recall, remember } from "../../ui/settings/labels.ts";
import { DAY_NO, mins, plusDays, type Section, type SubjectFile, type Term } from "../courses.ts";
import { dayName, meeting } from "../pulse/pulse.ts";
import { odds, type Place as Guessed } from "../where.ts";
import { keyOf, type Meets, type Mine, type Place, type Read } from "./paste.ts";

export const MINE_KEY = "campusfinder.classes";
const isText = (v: unknown): v is string => typeof v === "string", isPlace = (p: any) => [p?.at, p?.room].every((v) => v === undefined || isText(v));
const whole = (m: any): m is Mine => [m?.term, m?.subject, m?.number, m?.nbr].every(isText) && isPlace(m) &&
  (m.by === undefined || (Array.isArray(m.by) && m.by.every((b: any) => isPlace(b) && [b?.on, b?.to, b?.days, b?.start].every(isText))));

export function readMine(read = () => recall(MINE_KEY)): Mine[] {
  try {
    const v: unknown = JSON.parse(read() ?? "[]");
    return Array.isArray(v) ? v.filter(whole) : [];
  } catch {
    return [];
  }
}
const dayCode = (date: string) => Object.keys(DAY_NO).find((d) => DAY_NO[d] === new Date(date + "T00:00Z").getUTCDay())!;
const same = (a: Mine, b: Mine) => a.term === b.term && a.nbr === b.nbr;
/** `more` put in: a class there already keeps its place unless `more` names one. */
export const join = (list: Mine[], more: Mine[]): Mine[] =>
  [...list.map((m) => { const x = more.find((x) => same(x, m)); return x?.at || x?.room ? x : m; }), ...more.filter((x) => !list.some((m) => same(x, m)))];
/** What was read put in, less what it rules out. */
export const update = (list: Mine[], { found, out }: Pick<Read, "found" | "out">) => join(list.filter((m) => !out.includes(keyOf(m.term, m.nbr))), found);
export const without = (list: Mine[], m: Mine) => list.filter((x) => !same(x, m));

let saved: Mine[] | undefined;
const subs = new Set<() => void>();
export const mine = {
  get: () => (saved ??= readMine()),
  set(list: Mine[]) { saved = list; remember(MINE_KEY, JSON.stringify(list)); subs.forEach((f) => f()); },
  subscribe: (f: () => void) => (subs.add(f), () => void subs.delete(f)),
};

/** A saved class with its section in the schedule. */
export interface Row { m: Mine; s: Section }
/** rows: the classes found in the schedule; gone: those of a term not over that it no longer has. A class whose subject's file is not in yet, or whose term is over, is in neither. */
export function rowsOf(list: Mine[], terms: Term[], subjects: Record<string, SubjectFile>, today: string): { rows: Row[]; gone: Mine[] } {
  const rows: Row[] = [], gone: Mine[] = [];
  for (const m of list) {
    if (!subjects[m.subject] || !terms.some((t) => t.id === m.term && t.to >= today)) continue;
    const s = subjects[m.subject].sections[m.number]?.[m.term]?.find((x) => String(x.classNbr) === m.nbr);
    s ? rows.push({ m, s }) : gone.push(m);
  }
  return { rows, gone };
}
/** Where a class is on a day at a start: its place then, where it moves about. */
export function placed({ at, room, by }: Mine, date: string, start: string): Place {
  const day = dayCode(date), then = by?.filter((b: Meets) => b.start === start && b.days.includes(day)).sort((a, b) => b.on.localeCompare(a.on));
  // the latest to start that is not over: one day elsewhere lies within the usual ones
  return then?.find((b) => b.on <= date && date <= b.to) ?? then?.at(-1) ?? { at, room };
}
/** "ST 139", "ST", or the place as written where our map does not have it. */
export const placeSay = ({ at, room }: Place) => [at, room].filter(Boolean).join(" ");
/** The buildings to pick a class's from, those of our best guess first and marked so. */
export const choices = (buildings: { id: string; name: string }[], best?: Guessed) =>
  [...buildings.filter((b) => best?.in.includes(b.id)), ...buildings.filter((b) => !best?.in.includes(b.id))]
    .map((b) => ({ value: b.id, label: `${b.id} · ${b.name}`, ...(best?.in.includes(b.id) && { description: `Our guess${best.in.length > 1 ? `, ${best.in.join(" or ")}` : ""}, ${odds(best)} likely` }) }));
/** One meeting on a day, its class with the place it has then. */
export interface Slot extends Row { start: string; end: string }

const slots = (rows: Row[], a: AcademicDates | null, date: string): Slot[] =>
  meeting(rows.map((r) => ({ ...r.s, row: r })), a, date)
    .flatMap(({ s, times }) => [...new Map(times.map((t) => [t.start, t])).values()].map((t) => { const { at, room } = placed(s.row.m, date, t.start!); return { ...s.row, m: { ...s.row.m, at, room }, start: t.start!, end: t.end! }; }))
    .sort((x, y) => x.start.localeCompare(y.start));

/** The day to show: today until its last class is over at `min` minutes past midnight, else the next with a class; null when none is left. next: the class on now or next, by place in the list. */
export function dayOf(rows: Row[], a: AcademicDates | null, today: string, min: number): { date: string; list: Slot[]; next: number } | null {
  const last = rows.flatMap(({ s }) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "";
  for (let date = today; date <= last; date = plusDays(date, 1)) {
    const list = slots(rows, a, date), next = list.findIndex((x) => date > today || mins(x.end) > min);
    if (next >= 0) return { date, list, next };
  }
  return null;
}

/** The term My classes shows, with its classes alone. terms: those to pick from, each not over and with a class saved. picked: a term's id, or what starts with it (Week.tsx idOf);
 *  without one of those terms, the next class's. day: dayOf for its classes, so a term ahead opens on its first. */
export function shownTerm({ rows, gone }: ReturnType<typeof rowsOf>, all: Term[], a: AcademicDates | null, today: string, min: number, picked: string) {
  const terms = all.filter(({ id }) => rows.some(({ m }) => m.term === id) || gone.some((m) => m.term === id)), of = (id?: string) => terms.find((t) => t.id === id);
  const next = dayOf(rows, a, today, min), term = of(picked.split(" ")[0]) ?? of(next?.list[next.next].m.term) ?? terms[0], own = rows.filter(({ m }) => m.term === term?.id);
  return { terms, term, rows: own, gone: gone.filter((m) => m.term === term?.id), day: dayOf(own, a, today, min) };
}

/** A class in its day's column: which of the `of` places side by side it takes, more than one only where classes overlap. */
export interface Block { x: Slot; lane: number; of: number }
function beside(list: Slot[]): Block[] {
  let ends: number[] = [];
  return list.map((x) => {
    const from = mins(x.start);
    if (ends.every((e) => e <= from)) ends = [];
    const free = ends.findIndex((e) => e <= from), lane = free < 0 ? ends.length : free;
    ends[lane] = mins(x.end);
    return { x, lane, ends };
  }).map(({ x, lane, ends }) => ({ x, lane, of: ends.length }));
}
/** The week a day is in, from Monday, the weekend only where a class falls on it. off: why a day has none, where the university says. */
export function weekWith(day: string, rows: Row[], a: AcademicDates | null): { date: string; blocks: Block[]; off: string }[] {
  const monday = plusDays(day, -((new Date(day + "T00:00Z").getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => plusDays(monday, i)).map((date) => {
    const blocks = beside(slots(rows, a, date));
    return { date, blocks, off: blocks.length ? "" : offSay(academicDay(a, date)) };
  }).filter((d, i) => i < 5 || d.blocks.length);
}

/** A longer wait than this is no rush (min). */
const RUSH = 30;
/** The minutes between a class and the one after it, where the walk matters: both buildings known, not the same, and little time; negative when they overlap. */
export function between(x: Slot, y: Slot | undefined) {
  const wait = y && x.m.at && y.m.at && x.m.at !== y.m.at ? mins(y.start) - mins(x.end) : null;
  return wait !== null && wait <= RUSH ? wait : null;
}
/** A walk of `min` minutes from a building where there are `wait` between the classes (between). late: it takes longer than there is. */
export function walkSay(from: string, min: number, wait: number): { late: boolean; say: string } {
  const late = min > wait;
  return { late, say: !late ? `About ${min} min walk from ${from}` : wait <= 0 ? `No time to walk from ${from}, about ${min} min away` : `Tight: about ${min} min to walk from ${from}, ${wait} min between classes` };
}

/** When a class is, from now: "On now, until 13:45", "In 25 min, at 14:00", "Today at 14:00", "Mon, Jan 11 at 12:30". */
export function whenSay(x: Slot, date: string, today: string, min: number): string {
  const left = mins(x.start) - min;
  return date !== today ? `${dayName(date)} at ${x.start}` : left <= 0 ? `On now, until ${x.end}` : left < 60 ? `In ${left} min, at ${x.start}` : `Today at ${x.start}`;
}
