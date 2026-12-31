// The academic dates as one list: what kind each is, what is still to come, and what a search finds. Kinds go by the words
// the Registrar prints, so a new year needs no change here, and an entry no kind claims is under "Other". Pure.
import { addDays } from "../booking/slots.ts";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { words } from "../map/places/query/match.ts";

/** is: the first kind whose words an `other` entry has gets it. also: more words search finds the kind by. */
export const KINDS = [
  { id: "classes", label: "Classes and exams", is: /(first|last) day of .*classes|final exams|^block week$|^(end|start) of .*term|term (starts|ends)/i, also: "school semester session" },
  { id: "off", label: "Days off", is: /university closure|no classes/i, also: "" },
  { id: "fees", label: "Fees", is: /\bfees?\b|tuition|payment|sponsorship|upass/i, also: "pay tuition fees payment u-pass" },
  { id: "enrolment", label: "Enrolment", is: /waitlist|\b(drop|add|swap|withdraw|registration|enrol\w*)\b|course schedule/i, also: "register enrol enroll enrollment" },
  { id: "awards", label: "Awards", is: /scholarship|bursary|award/i, also: "bursaries financial aid" },
  { id: "graduation", label: "Graduation", is: /graduation|convocation|degree/i, also: "graduate grad" },
  { id: "other", label: "Other", is: /(?:)/, also: "" },
] as const;
export type Kind = (typeof KINDS)[number]["id"];
export const isKind = (k: string | null): k is Kind => KINDS.some((x) => x.id === k);

/** One date. from null: the page has no day for it yet, or only `printed` words ("Early May, 2027"). also: words search finds it by. */
export interface DateRow { from: string | null; to?: string; printed?: string; text: string; term?: string; kind: Kind; also?: string }

/** "Winter" of "Winter 2027". */
const season = (term: string) => term.split(" ")[0];
/** Every date of the file, soonest first, those with no day last. */
export function dateRows(a: AcademicDates): DateRow[] {
  const rows: DateRow[] = [
    ...a.terms.flatMap(({ name: term, classes: [first, last], exams }): DateRow[] => [
      { from: first, text: `First day of ${season(term)} classes`, term, kind: "classes", also: "start starts begin begins" },
      ...(last ? [{ from: last, text: `Last day of ${season(term)} classes`, term, kind: "classes", also: "end ends finish" } as const] : []),
      { from: exams[0], to: exams[1], text: `${season(term)} final exams`, term, kind: "classes", also: "finals" },
    ]),
    ...a.closures.map((d): DateRow => ({ from: d.from, to: d.to, text: `${d.name}, university closed`, kind: "off", also: `closure holiday holidays${/^holiday observance/i.test(d.name) ? " christmas winter break" : ""}` })),
    ...a.breaks.map((d): DateRow => ({ from: d.from, to: d.to, text: "Term break, no classes", kind: "off", also: "reading week" })),
    ...(a.other ?? []).map((o): DateRow => ({ ...o, kind: KINDS.find((k) => k.is.test(o.text))!.id })),
  ];
  return rows.sort((x, y) => (x.from ?? "9").localeCompare(y.from ?? "9"));
}

/** Not over by `today`, or with no day yet. */
export const coming = (rows: DateRow[], today: string) => rows.filter((r) => !r.from || (r.to ?? r.from) >= today);

const show = (d: string, options: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-CA", { timeZone: "UTC", ...options });
/** Rows still to come, sorted, under their month ("January 2027"); one already on is under today's. */
export function byMonth(rows: DateRow[], today: string): [month: string, rows: DateRow[]][] {
  const out: [string, DateRow[]][] = [];
  for (const r of rows) {
    const month = r.from ? show(r.from < today ? today : r.from, { month: "long", year: "numeric" }) : "No day posted yet";
    if (out.at(-1)?.[0] === month) out.at(-1)![1].push(r);
    else out.push([month, [r]]);
  }
  return out;
}
/** A month's rows by the day they start, for one date beside all of them: "now" for those already on, null for those with no day. */
export function byDay(rows: DateRow[], today: string): [day: string | null, rows: DateRow[]][] {
  const out: [string | null, DateRow[]][] = [];
  for (const r of rows) {
    const day = r.from && r.from < today ? "now" : r.from;
    if (out.length && out.at(-1)![0] === day) out.at(-1)![1].push(r);
    else out.push([day, [r]]);
  }
  return out;
}
/** "Fri, Jan 29" */
export const dayText = (d: string) => show(d, { weekday: "short", month: "short", day: "numeric" });
/** "Fri, Jan 29", "Fri, Dec 25 to Thu, Dec 31", "Early May, 2027" as printed, "Not posted yet". */
export function whenText(r: Pick<DateRow, "from" | "to" | "printed">): string {
  return !r.from ? r.printed ?? "Not posted yet" : r.to ? `${dayText(r.from)} to ${dayText(r.to)}` : dayText(r.from);
}
const daysFrom = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** "Today", "Tomorrow", "In 12 days", "On now"; "" with no day. */
export function leftText(r: Pick<DateRow, "from" | "to">, today: string): string {
  if (!r.from) return "";
  if (r.from <= today) return r.to && r.to !== today ? "On now" : r.from === today ? "Today" : "Last day";
  return r.from === addDays(today, 1) ? "Tomorrow" : `In ${daysFrom(today, r.from)} days`;
}
/** How near a day is said from this many days before it. */
const NEAR = 14;
/** leftText of a day in the next two weeks, else "". */
export const nearText = (day: string, today: string) => (day <= addDays(today, NEAR) ? leftText({ from: day }, today) : "");

/** A part of a term, its place along it from 0 to 1. to: null where no last day is printed (the classes of Spring 2027). */
export interface TermPart { kind: "classes" | "break" | "exams"; from: string; to: string | null; start: number; end: number }
/** The term `today` is in, or the next one: its classes, breaks and exams, and where along it today is, null before it starts. Null after the last. */
export function termParts(a: AcademicDates, today: string): { name: string; parts: TermPart[]; at: number | null } | null {
  const t = a.terms.find((x) => x.exams[1] >= today);
  if (!t) return null;
  const { classes: [first, last], exams } = t, whole = daysFrom(first, exams[1]) + 1;
  // with no last day it is drawn up to the exams
  const part = (kind: TermPart["kind"], from: string, to: string | null): TermPart => ({ kind, from, to, start: daysFrom(first, from) / whole, end: (daysFrom(first, to ?? addDays(exams[0], -1)) + 1) / whole });
  return {
    name: t.name,
    parts: [part("classes", first, last),...a.breaks.filter((b) => b.from > first && b.from < exams[0]).map((b) => part("break", b.from, b.to ?? b.from)), part("exams", ...exams)],
    at: today < first ? null : (daysFrom(first, today) + 0.5) / whole,
  };
}

/** Words that ask for dates as such, those that ask for the ones to act by, and words of a question that say nothing about which. */
const ASK = new Set(["date", "dates", "deadline", "deadlines", "when"]), ACT = new Set(["deadline", "deadlines"]);
const ACT_BY = /deadline|last day to|closes/i, A_DAY = /\b(first|last) day\b/i;
const FILL = new Set(["is", "are", "the", "a", "an", "of", "for", "to", "do", "does", "i", "my", "we", "it", "in", "on", "by", "day", "days", "last", "important", "academic", "university", "what", "next", "have"]);
/** Alone these name a term or a season, not a date. */
const SEASON = new Set(["fall", "winter", "spring", "summer"]);
const FEW = 3;

/** The soonest dates for q. asked: q is about the university's dates, so they list first; "when does the library open" is not. more: there are others. */
export function findDates(rows: DateRow[], q: string, today: string): { hits: DateRow[]; asked: boolean; more?: boolean } {
  const ws = words(q), asked = ws.some((w) => ASK.has(w)) || A_DAY.test(q), act = ws.some((w) => ACT.has(w)), terms = ws.filter((w) => !ASK.has(w) && !FILL.has(w));
  // a letter or two finds rooms and buildings, not dates
  if (!asked && terms.join("").length < 3) return { hits: [], asked };
  const has = (all: string[], t: string) => all.some((w) => w === t || (t.length > 2 && w.startsWith(t)));
  const hits = coming(rows, today).filter((r) => {
    if (act && !ACT_BY.test(r.text)) return false;
    const own = words(`${r.text} ${r.also ?? ""} ${KINDS.find((k) => k.id === r.kind)!.also}`), term = words(r.term ?? "");
    return terms.every((t) => has(own, t) || has(term, t)) && (asked || terms.some((t) => !SEASON.has(t) && has(own, t)));
  });
  return { hits: hits.slice(0, FEW), asked: asked && (!terms.length || hits.length > 0), ...(hits.length > FEW && { more: true }) };
}
