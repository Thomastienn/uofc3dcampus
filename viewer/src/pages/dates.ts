// The page about academic dates: each term's main dates, then every date by month. Pure.
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { byMonth, dateRows, dayText, whenText, type DateRow } from "../dates/list.ts";
import { PAGE } from "../dates/read.ts";
import { count, day, esc, fit, fold, glance, link, rows, type Page } from "./page.ts";

/** "Dec 8-18", "Sep 1-Dec 4": dayText without its weekday. */
function range(from: string, to: string): string {
  const [a, b] = [from, to].map((d) => dayText(d).split(", ")[1]);
  return `${a}-${from.slice(0, 7) === to.slice(0, 7) ? b.split(" ")[1] : b}`;
}
/** One day as a tile: "Sep 1", "First day of classes, Tue". */
const dayTile = (d: string, what: string): [string, string] => { const [week, date] = dayText(d).split(", "); return [date, `${what}, ${week}`]; };
/** The breaks that start during a term's classes. */
const breaksOf = (a: AcademicDates, { classes, exams }: AcademicDates["terms"][number]) => a.breaks.filter((b) => b.from >= classes[0] && b.from <= (classes[1] ?? exams[0]));

/** A term in one sentence for a search result, without what the Registrar's page does not print. */
export function termSay(a: AcademicDates, t: AcademicDates["terms"][number]): string {
  const [first, last] = t.classes;
  return `${t.name}: ${[last ? `classes ${range(first, last)}` : `classes start ${dayText(first).split(", ")[1]}`,
    ...breaksOf(a, t).map((b) => `reading week ${range(b.from, b.to ?? b.from)}`), `exams ${range(...t.exams)}`].join(", ")}.`;
}

/** A month's dates, those of one day and term together. */
function monthRows(rs: DateRow[]): string {
  const days = new Map<string, DateRow[]>();
  for (const r of rs) days.set(`${whenText(r)}|${r.term}`, [...days.get(`${whenText(r)}|${r.term}`) ?? [], r]);
  return rows([...days.values()].map((ds) => [esc(whenText(ds[0])), ds.map((r) => esc(r.text)).join("<br>"), esc(ds[0].term ?? "")]));
}

export function datesPage(a: AcademicDates): Page {
  const years = a.covers.map((d) => d.slice(0, 4)).join("-"), [one, two] = a.terms.map((t) => termSay(a, t));
  return {
    path: "/dates/", title: `UCalgary academic dates ${years}: exams, reading week`,
    description: fit(155, [one, two].filter(Boolean).join(" "), `UCalgary academic dates. ${one}`),
    h1: `UCalgary academic dates ${years}`,
    lead: `<p class="note">Read ${day(a.fetched)}. For deadlines, check ${link(PAGE, "the Registrar's page")}.</p>`,
    body: `${a.terms.map((t) => `<h2>${esc(t.name)}</h2>${glance([
      dayTile(t.classes[0], "First day of classes"),
      ...breaksOf(a, t).map((b): [string, string] => [range(b.from, b.to ?? b.from), "Term break (reading week)"]),
      ...(t.classes[1] ? [dayTile(t.classes[1], "Last day of classes")] : []),
      [range(...t.exams), "Final exams"],
    ])}`).join("")}
<h2>In your calendar</h2><p>${link("/api/dates.ics", "Subscribe to the calendar")}. It is read again about every 6 hours.</p>
<h2>All dates by month</h2>${byMonth(dateRows(a), a.covers[0]).map(([month, rs]) => fold(month, count(rs.length, "date"), monthRows(rs))).join("")}`,
    line: `term, exam, holiday, enrolment and fee dates for ${years}`, read: a.fetched, sources: a.credits.map((c) => ({ ...c, read: a.fetched })),
  };
}
