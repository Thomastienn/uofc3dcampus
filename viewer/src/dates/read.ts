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

/** The page's entries in its order: each term is an accordion of a date in bold over its list. */
function entries(page: string): Entry[] {
  const out: Entry[] = [];
  for (const [, title, body] of page.matchAll(/minimal-accordion-item-title".*?<a[^>]*>(.*?)<span.*?minimal-accordion-item-body">(.*?)<\/div>/gs)) {
    const term = text(title).split(" (")[0];
    let at: Span[] = [];
    for (const [, date, item] of body.matchAll(/<strong>(.*?)<\/strong>|<li>(.*?)<\/li>/gs)) {
      if (item === undefined) at = text(date) ? spans(text(date)) : at;
      else out.push(...at.map((s) => ({ ...s, text: text(item), term })));
    }
  }
  return out;
}

const must = (ok: unknown, why: string) => { if (!ok) throw new Error(`academic dates: ${why}`); };

/** The page's dates; throws when its words or markup changed so that a term, closure or break would go missing. fetched: the day it was read. */
export function readDates(page: string, fetched: string): AcademicDates {
  const found = entries(page), closures: Days[] = [], breaks: Days[] = [], other: NonNullable<AcademicDates["other"]> = [];
  type Ends = [string | null, string | null];
  const terms = new Map(found.map((e) => [e.term, { classes: [null, null] as Ends, exams: [null, null] as Ends, open: false }]));
  for (const e of found) {
    const off = /university closure/i.test(e.text) ? closures : /no classes/i.test(e.text) ? breaks : null, edge = EDGE.exec(e.text);
    if (e.from && off) off.push({ from: e.from, ...(e.to && { to: e.to }), name: e.text.split(" (")[0] });
    else if (e.from && edge) {
      must(e.term.startsWith(edge[2]), `"${e.text}" is under ${e.term}`);
      terms.get(e.term)![edge[3].toLowerCase() === "classes" ? "classes" : "exams"][/last|end/i.test(edge[1]) ? 1 : 0] = e.from;
    } else {
      other.push(e);
      if (edge) terms.get(e.term)!.open = true; // the page says this day is not set yet
    }
  }
  // a term without these days would read as no term at all; one whose days are not set yet is left out until they are
  const whole = [...terms].flatMap(([name, { classes, exams, open }]) => {
    if (classes[0] && exams[0] && exams[1]) return [{ name, classes, exams } as AcademicDates["terms"][number]];
    must(open, `${name} has no first day of classes or no exam days`);
    return [];
  });
  must(whole.length, "no term");
  must(closures.length && breaks.length, "no closures or no breaks");
  const days = found.flatMap((e) => [e.from, e.to]).filter((d): d is string => !!d).sort();
  return {
    formatVersion: 1, source: PAGE, fetched,
    credits: [{ what: "Holidays, term breaks and exam dates", source: "University of Calgary Registrar, Academic dates", url: PAGE }],
    covers: [days[0], days.at(-1)!], closures, breaks, terms: whole, other,
  };
}
