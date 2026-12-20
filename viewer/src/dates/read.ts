// Reads the Registrar's academic dates page into data/academic_dates.json's shape (hours/academic.ts AcademicDates), every
// entry as printed. The Worker runs it on a timer (feed.ts) and scripts/fetch_academic_dates.ts by hand. Pure.
import type { AcademicDates, Days } from "../campus/facts/hours/academic.ts";
import { plain } from "../events/read.ts";

export const PAGE = "https://www.ucalgary.ca/registrar/dates";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SPAN = /^(?:([A-Z][a-z]+)\.? )?(\d{1,2})(?: ?[-–—] ?(?:([A-Z][a-z]+)\.? )?(\d{1,2}))?$/;
const EDGE = /^(First day|Start|Last day|End) of (Fall|Winter|Spring|Summer)(?: Term)? (classes|final exams)$/i;

/** When an entry is: from null with no `printed` where the page says TBD; `printed`: its words, when they are not a date. */
interface Span { from: string | null; to?: string; printed?: string }
interface Entry extends Span { text: string; term: string }

const text = (markup: string) => plain(markup.replace(/<[^>]+>/g, ""), 300);

/** The days of a printed date: "Dec. 25–31, 2026", "March 23-24, 30-31, and April 1-2, 2027". One not understood is kept as
 *  printed ("Early May, 2027"), never half read, since that would be a wrong day. */
export function spans(printed: string): Span[] {
  if (printed.startsWith("TBD")) return [{ from: null }];
  const unread: Span[] = [{ from: null, printed }], out: Span[] = [];
  const [, days, year] = /^(.*), (\d{4})$/.exec(printed) ?? [];
  if (!days) return unread;
  let month = -1;
  for (const part of days.split(/,? and |, /)) {
    const m = SPAN.exec(part), ends: string[] = [];
    if (!m) return unread;
    for (const [name, d] of [[m[1], m[2]], [m[3], m[4]]]) {
      if (name) month = MONTHS.indexOf(name.slice(0, 3).toLowerCase());
      if (!d) continue;
      const at = new Date(Date.UTC(+year, month, +d));
      if (month < 0 || at.getUTCDate() !== +d) return unread; // no month, or no such day
      ends.push(at.toISOString().slice(0, 10));
    }
    if (ends[1] && ends[1] < ends[0]) return unread;
    out.push({ from: ends[0], ...(ends[1] && { to: ends[1] }) });
  }
  return out;
}

const must = (ok: unknown, why: string) => { if (!ok) throw new Error(`academic dates: ${why}`); };

/** The page's entries in its order: each term is an accordion of a date in bold over its list. Throws when an entry would be
 *  missed: one under no date, or a list cut short by a box inside it. */
function entries(page: string): Entry[] {
  const out: Entry[] = [];
  for (const [, title, body] of page.matchAll(/minimal-accordion-item-title".*?<a[^>]*>(.*?)<span.*?minimal-accordion-item-body">(.*?)<\/div>/gs)) {
    const term = text(title).split(" (")[0];
    let at: Span[] = [], read = 0;
    for (const [, date, item] of body.matchAll(/<(?:strong|b)\b[^>]*>(.*?)<\/(?:strong|b)>|<li\b[^>]*>(.*?)<\/li>/gs)) {
      if (item === undefined) { at = text(date) ? spans(text(date)) : at; continue; }
      must(at.length, `"${text(item)}" has no date`);
      out.push(...at.map((s) => ({ ...s, text: text(item), term })));
      read++;
    }
    must(!/<div\b/.test(body) && read === (body.match(/<li\b/g) ?? []).length, `${term} is laid out in a new way`);
  }
  return out;
}

/** The page's dates; throws when its words or markup changed so that a term, closure or break would go missing. fetched: the day it was read. */
export function readDates(page: string, fetched: string): AcademicDates {
  const found = entries(page), closures: Days[] = [], breaks: Days[] = [], other: NonNullable<AcademicDates["other"]> = [];
  const terms: AcademicDates["terms"] = [], open: [string, string][] = [], byTerm = new Map<string, Entry[]>();
  for (const e of found) byTerm.set(e.term, [...(byTerm.get(e.term) ?? []), e]);
  for (const [name, all] of byTerm) {
    const classes: [string | null, string | null] = [null, null], exams: [string | null, string | null] = [null, null];
    const edges = all.filter((e) => EDGE.test(e.text));
    for (const e of edges) {
      const [, side, season, what] = EDGE.exec(e.text)!;
      must(name.toLowerCase().startsWith(season.toLowerCase()), `"${e.text}" is under ${name}`);
      (what.toLowerCase() === "classes" ? classes : exams)[/last|end/i.test(side) ? 1 : 0] = e.from;
    }
    // a term whose days are not all set yet is no term until they are: the days it has are listed as printed
    const whole = classes[0] && exams[0] && exams[1];
    if (whole) terms.push({ name, classes, exams } as AcademicDates["terms"][number]);
    else {
      must(edges.some((e) => !e.from), `${name} has no first day of classes or no exam days`);
      const days = all.flatMap((e) => [e.from, e.to]).filter((d): d is string => !!d).sort();
      if (days.length) open.push([days[0], days.at(-1)!]);
    }
    for (const e of all) {
      const off = /university closure/i.test(e.text) ? closures : /no classes/i.test(e.text) ? breaks : null;
      if (e.from && off) off.push({ from: e.from, ...(e.to && { to: e.to }), name: e.text.split(" (")[0] });
      else if (!whole || !edges.includes(e)) other.push(e);
    }
  }
  must(terms.length, "no term");
  must(closures.length && breaks.length, "no closures or no breaks");
  const days = found.flatMap((e) => [e.from, e.to]).filter((d): d is string => !!d).sort();
  return {
    formatVersion: 1, source: PAGE, fetched,
    credits: [{ what: "Holidays, term breaks and exam dates", source: "University of Calgary Registrar, Academic dates", url: PAGE }],
    covers: [days[0], days.at(-1)!], ...(open.length && { open }), closures, breaks, terms, other,
  };
}
