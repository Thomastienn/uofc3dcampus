// The dated words of a building's Campus Security hours, its holiday column ("Secured Dec 24th at 1200 - Jan 4th", "Dec 25/26th
// Closed"), read into the days they name, and the days the Registrar lists as a closure, when the regular week says nothing. A column
// with a line not understood is never half-read. Pure.
import { addDays } from "../../../booking/slots.ts";
import { academicDay, offSay, type AcademicDates } from "./academic.ts";
import { hhmm } from "./changed.ts";
import type { OpenState } from "./closed.ts";
import { week, type HoursRow, type Said } from "./hours.ts";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = `(?:${MONTHS.join("|")})[a-z]*\\.?`, DATE = "\\d{1,2}(?:st|nd|rd|th)?", AT = / at (\d\d)(\d\d)/;
/** "Secured Dec 24th at 1200 - Jan 4th", "Dec 25/26th Closed", "Dec 27th -31st 1000 - 1500", "Regular Hours Dec 28th - 31st". */
const LINE = new RegExp(`^(?:(secured|closed|regular hours) )?(${MONTH} ${DATE}(?:${AT.source})?(?: ?[-–/&] ?(?:${MONTH} )?${DATE})*)(?: (secured|closed|(\\d\\d)(\\d\\d) ?[-–] ?(\\d\\d)(\\d\\d)))?$`, "i");

/** The year's day nearest the middle of the list's month ("Updated December 2026"): its January is the next year's. */
function nearest(month: number, date: number, updated: string): string | null {
  const m = /([A-Z][a-z]+) (?:\d{1,2}, )?(\d{4})$/.exec(updated.trim()), made = m ? Date.parse(`15 ${m[1]} ${m[2]} UTC`) : NaN;
  if (Number.isNaN(made)) return null;
  const t = [-1, 0, 1].map((y) => Date.UTC(+m![2] + y, month, date)).sort((a, b) => Math.abs(a - made) - Math.abs(b - made))[0];
  return new Date(t).getUTCDate() === date ? new Date(t).toISOString().slice(0, 10) : null; // not Feb 31
}

/** The days one printed line names; none for words about no date or not about the building's doors; null when not understood. */
function spansOf(line: string, updated: string): Said[] | null {
  const bare = line.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(); // in brackets: a note
  if (!bare || /^(secured 24 ?hrs|regular hours|loading dock\b.*)$/i.test(bare)) return [];
  const m = LINE.exec(bare), says = m && (m[1] ?? m[5] ?? (/\(card access only\)/i.test(line) ? "secured" : ""));
  if (!m || !says || (m[1] && m[5])) return null;
  const at = m[3] ? +m[3] * 60 + +m[4] : undefined;
  const day: Said["day"] = /^regular/i.test(says) ? "usual" : m[6] ? { open: +m[6] * 60 + +m[7], close: +m[8] * 60 + +m[9] } : "secured";
  if ((typeof day === "object" && day.open >= day.close) || (at !== undefined && day !== "secured")) return null;
  let month = -1;
  const out: Said[] = [];
  for (const part of m[2].replace(AT, "").split(/ ?[/&] ?/)) {
    const ends = part.split(/ ?[-–] ?/).map((d) => {
      const [, name, date] = /^([a-z]+)?\.? ?(\d+)/i.exec(d)!;
      if (name) month = MONTHS.indexOf(name.slice(0, 3).toLowerCase());
      return nearest(month, +date, updated);
    });
    const [from, to = from] = ends;
    if (!from || !to || to < from || ends.length > 2) return null;
    out.push({ from, to, day, ...(at !== undefined && !out.length && { at }) });
  }
  return out;
}

/** HoursRow.dates and said of a row. updated: the list's own date line; closures: the days the university is closed (academic.ts). */
export function datesOf(row: HoursRow, updated: string | null, closures: string[]): Pick<HoursRow, "dates" | "said"> {
  const w = week(row), usual = (d: string) => w?.[new Date(d).getUTCDay()] ?? "unknown";
  const read = row.holiday?.split("\n").map((l) => spansOf(l, updated ?? "")), spans = read?.every((x) => x !== null) ? read.flat() : undefined;
  const dates: NonNullable<HoursRow["dates"]> = {};
  // "Secured Dec 24th - Jan 4th" does not say whether it opens on Jan 4, unless the next line starts the day after
  const said = spans?.map((s, i): Said => (s.day === "secured" && s.to > s.from && spans[i + 1]?.from !== addDays(s.to, 1) ? { ...s, doubt: true } : s));
  for (const s of said ?? []) {
    for (let d = s.from; d <= s.to; d = addDays(d, 1)) {
      const u = usual(d);
      if (s.doubt && d === s.to) dates[d] ??= u === "secured" ? u : "unknown";
      else if (s.day === "usual") dates[d] = u;
      else if (s.at === undefined || d > s.from || u === "secured") dates[d] = s.day;
      else dates[d] = u === "unknown" ? u : u.open < s.at ? { open: u.open, close: Math.min(u.close, s.at) } : "secured";
    }
  }
  for (const d of closures) if (usual(d) !== "secured") dates[d] ??= "unknown";
  return { dates, said };
}

const dayMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", month: "short", day: "numeric" });
const md = (d: string) => dayMonth.format(new Date(d)).replace(".", "");
/** "Dec 25", "Dec 25 – 27", "Dec 30 – Jan 2", "From Dec 24, 12:00", "From Dec 24, 12:00 until Jan 4". */
function daysSay({ from, to, at, doubt }: Said): string {
  const start = md(from) + (at === undefined ? "" : `, ${hhmm(at)}`);
  if (doubt || at !== undefined) return `From ${start}${to > from ? ` until ${md(to)}` : ""}`;
  return to === from ? start : `${start} – ${from.slice(0, 7) === to.slice(0, 7) ? +to.slice(8) : md(to)}`;
}
const hoursSay = (day: Said["day"]) => (day === "usual" ? "Regular hours" : day === "secured" ? "Closed" : `${hhmm(day.open)}–${hhmm(day.close)}`);

/** The holiday column's days not over by `today`, days in a row with the same hours as one: "Dec 25 – 26", "Closed". */
export function holidayRows(said: Said[], today: string): { days: string; hours: string }[] {
  const out: Said[] = [];
  for (const s of said) {
    const last = out.at(-1);
    if (last && !last.doubt && last.at === undefined && s.at === undefined && !s.doubt && addDays(last.to, 1) === s.from && hoursSay(last.day) === hoursSay(s.day)) out[out.length - 1] = { ...last, to: s.to };
    else out.push(s);
  }
  return out.filter((s) => s.to >= today).map((s) => ({ days: daysSay(s), hours: hoursSay(s.day) }));
}

/** Days before a dated line starts from which a card says it. */
const SOON = 7;
/** One door's dated day in a few words: none on an ordinary day, or when the state beside it says enough. */
function wordsOf({ said = [] }: HoursRow, today: string, { state, until }: OpenState): string {
  // the longest of today's: "Jan 2nd/3rd (Card Access Only)" is inside a longer closure
  const now = said.filter((x) => x.from <= today && today <= x.to).sort((a, b) => b.to.localeCompare(a.to))[0];
  if (now && now.day !== "usual" && now.day !== "secured") return "Holiday hours";
  if (now?.day === "secured" && state === "closed") return now.doubt && !until ? `Until ${md(now.to)}` : "";
  if (now?.day === "secured" && now.to === today && now.from < today) return `Closed until ${md(now.to)}`;
  const s = now ?? said.find((x) => x.from > today && x.from <= addDays(today, SOON));
  if (!s || s.day === "usual") return "";
  const days = daysSay(s);
  return s.day === "secured" ? `Closed ${days.replace("From", "from")}` : `${days}: ${hoursSay(s.day)}`;
}
/** What a card adds to a building's state on a day out of the ordinary. unlisted: the list does not say its hours; words: until when it is
 *  closed, a closure or hours of its own in the next days, by door where the doors differ, or why the list has none. */
export function dayOff(rows: HoursRow[] | undefined, today: string, academic: AcademicDates | null, state: OpenState): { unlisted: boolean; words: string[] } {
  const unlisted = !!rows?.some((r) => r.dates?.[today] === "unknown");
  const said = (rows ?? []).flatMap((r) => { const say = wordsOf(r, today, state); return say ? [{ door: r.door, say }] : []; });
  const lines = [...new Set(said.map((x) => x.say))], words = lines.length < 2 && said.length === (rows ?? []).length ? lines : said.map(({ door, say }) => (door ? `${door}: ${say}` : say));
  return { unlisted, words: words.length || !unlisted ? words : [offSay(academicDay(academic, today))].filter(Boolean) };
}
/** Whether a row's holiday column is still worth reading on `today`: some of its days are to come, or it is not understood. */
export const holidayAhead = (r: HoursRow, today: string) => !!r.holiday && (!r.said || r.said.some((s) => s.to >= today));
