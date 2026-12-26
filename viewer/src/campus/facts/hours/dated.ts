// The dated words of a building's Campus Security hours, its holiday column ("Secured Dec 24th at 1200 - Jan 4th", "Dec 25/26th
// Closed"), read into the days they name, and the days the Registrar lists as a closure, when the regular week says nothing. A column
// with a line not understood is never half-read. Pure.
import { addDays } from "../../../booking/slots.ts";
import { academicDay, offSay, type AcademicDates } from "./academic.ts";
import { week, type Day, type HoursRow } from "./hours.ts";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = `(?:${MONTHS.join("|")})[a-z]*\\.?`, DATE = "\\d{1,2}(?:st|nd|rd|th)?", AT = / at (\d\d)(\d\d)/;
/** "Secured Dec 24th at 1200 - Jan 4th", "Dec 25/26th Closed", "Dec 27th -31st 1000 - 1500", "Regular Hours Dec 28th - 31st". */
const LINE = new RegExp(`^(?:(secured|closed|regular hours) )?(${MONTH} ${DATE}(?:${AT.source})?(?: ?[-–/&] ?(?:${MONTH} )?${DATE})*)(?: (secured|closed|(\\d\\d)(\\d\\d) ?[-–] ?(\\d\\d)(\\d\\d)))?$`, "i");

/** The days from `from` to `to`; at: the minute the first of them closes, open till then as usual. */
interface Span { from: string; to: string; line: string; day: Day | "usual"; at?: number }

/** The year's day nearest the middle of the list's month ("Updated December 2026"): its January is the next year's. */
function nearest(month: number, date: number, updated: string): string | null {
  const m = /([A-Z][a-z]+) (?:\d{1,2}, )?(\d{4})$/.exec(updated.trim()), made = m ? Date.parse(`15 ${m[1]} ${m[2]} UTC`) : NaN;
  if (Number.isNaN(made)) return null;
  const t = [-1, 0, 1].map((y) => Date.UTC(+m![2] + y, month, date)).sort((a, b) => Math.abs(a - made) - Math.abs(b - made))[0];
  return new Date(t).getUTCDate() === date ? new Date(t).toISOString().slice(0, 10) : null; // not Feb 31
}

/** The days one printed line names; none for words about no date or not about the building's doors; null when not understood. */
function spansOf(line: string, updated: string): Span[] | null {
  const bare = line.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(); // in brackets: a note
  if (!bare || /^(secured 24 ?hrs|regular hours|loading dock\b.*)$/i.test(bare)) return [];
  const m = LINE.exec(bare), says = m && (m[1] ?? m[5] ?? (/\(card access only\)/i.test(line) ? "secured" : ""));
  if (!m || !says || (m[1] && m[5])) return null;
  const at = m[3] ? +m[3] * 60 + +m[4] : undefined;
  const day: Span["day"] = /^regular/i.test(says) ? "usual" : m[6] ? { open: +m[6] * 60 + +m[7], close: +m[8] * 60 + +m[9] } : "secured";
  if ((typeof day === "object" && day.open >= day.close) || (at !== undefined && day !== "secured")) return null;
  let month = -1;
  const out: Span[] = [];
  for (const part of m[2].replace(AT, "").split(/ ?[/&] ?/)) {
    const ends = part.split(/ ?[-–] ?/).map((d) => {
      const [, name, date] = /^([a-z]+)?\.? ?(\d+)/i.exec(d)!;
      if (name) month = MONTHS.indexOf(name.slice(0, 3).toLowerCase());
      return nearest(month, +date, updated);
    });
    const [from, to = from] = ends;
    if (!from || !to || to < from || ends.length > 2) return null;
    out.push({ from, to, line: line.trim(), day, ...(at !== undefined && !out.length && { at }) });
  }
  return out;
}

/** HoursRow.dates and said of a row. updated: the list's own date line; closures: the days the university is closed (academic.ts). */
export function datesOf(row: HoursRow, updated: string | null, closures: string[]): Pick<HoursRow, "dates" | "said"> {
  const w = week(row), usual = (d: string) => w?.[new Date(d).getUTCDay()] ?? "unknown";
  const read = row.holiday?.split("\n").map((l) => spansOf(l, updated ?? "")), spans = read?.every((x) => x !== null) ? read.flat() : undefined;
  const dates: NonNullable<HoursRow["dates"]> = {};
  spans?.forEach((s, i) => {
    for (let d = s.from; d <= s.to; d = addDays(d, 1)) {
      const u = usual(d);
      // "Secured Dec 24th - Jan 4th" does not say whether it opens on Jan 4, unless the next line starts the day after
      if (s.day === "secured" && d === s.to && s.to > s.from && spans[i + 1]?.from !== addDays(d, 1)) dates[d] ??= u === "secured" ? u : "unknown";
      else if (s.day === "usual") dates[d] = u;
      else if (s.at === undefined || d > s.from || u === "secured") dates[d] = s.day;
      else dates[d] = u === "unknown" ? u : u.open < s.at ? { open: u.open, close: Math.min(u.close, s.at) } : "secured";
    }
  });
  for (const d of closures) if (usual(d) !== "secured") dates[d] ??= "unknown";
  return { dates, said: spans?.map(({ from, to, line }) => ({ from, to, line })) };
}

/** Days before a dated line starts from which a card says it. */
const SOON = 7;
/** The list's own words for `today`, or for the next of its dates when that is near; by door where the doors differ. */
function wordsFor(rows: HoursRow[] | undefined, today: string): string[] {
  const said = (rows ?? []).flatMap(({ door, said = [] }) => {
    const s = said.filter((x) => x.from <= today && today <= x.to).at(-1) ?? said.find((x) => x.from > today && x.from <= addDays(today, SOON));
    return s ? [{ door, line: s.line }] : [];
  });
  const lines = [...new Set(said.map((x) => x.line))];
  return lines.length < 2 ? lines : said.map(({ door, line }) => (door ? `${door}: ${line}` : line));
}
/** What a card adds to a building's state on a day out of the ordinary. unlisted: the list does not say its hours; words: the list's own, or why it has none. */
export function dayOff(rows: HoursRow[] | undefined, today: string, academic: AcademicDates | null): { unlisted: boolean; words: string[] } {
  const unlisted = !!rows?.some((r) => r.dates?.[today] === "unknown"), words = wordsFor(rows, today);
  return { unlisted, words: words.length || !unlisted ? words : [offSay(academicDay(academic, today))].filter(Boolean) };
}
/** Whether a row's holiday column is still worth reading on `today`: some of its days are to come, or it is not understood. */
export const holidayAhead = (r: HoursRow, today: string) => !!r.holiday && (!r.said || r.said.some((s) => s.to >= today));
