// Reads the Campus Security hours list's strings as printed ("M-F 0600-1900", "Sat/Sun Secured", "Sat 0600-1700, Sun
// Secured") into each week day's hours. A string that is not fully understood is never half-read: the row shows as printed.
// The regular week only: dated.ts reads the holiday column. Pure.
import type { Changed } from "./changed.ts";

/** One row of the list for a building (data/building_info.json): the whole building, or one named door. holiday: the column of dated
 *  hours as printed, its lines joined by \n. The app adds, as the facts load (facts.ts, dated.ts): dates, the days that do not go by the
 *  week ("unknown": the list does not say), and said, the days each holiday line names; no said when the column is not understood. */
export interface HoursRow {
  place: string; door: string | null; regular: string; weekend: string; holiday?: string; changed?: Changed<{ regular: string; weekend: string }>;
  dates?: Record<string, Day | "unknown">; said?: Said[];
}

/** Days the holiday column gives hours of their own. at: the minute the first of them closes, open till then as usual; doubt: the list does not say
 *  whether `to` is still one of them; note: its words in brackets. */
export interface Said { from: string; to: string; day: Day | "usual"; at?: number; doubt?: true; note?: string }

/** A day's hours in minutes from midnight, or secured (card access only) all day. */
export type Day = { open: number; close: number } | "secured";

const DAYS: Record<string, number> = { sun: 0, m: 1, mon: 1, tu: 2, tue: 2, w: 3, wed: 3, th: 4, thu: 4, f: 5, fri: 5, sat: 6 };

/** Week days of "M-F", "Sat/Sun", "Fri", "Fri-Mon" (wraps), and "M-", "Tu-": the PDF drops the "Th" letter pair
 *  (scripts/fetch_hours.py), so an open range ends on Thursday. null: not understood. */
function days(spec: string): number[] | null {
  const range = /^(\w+)-(\w*)$/.exec(spec);
  const names = range ? [range[1], range[2] || "th"] : spec.split("/");
  const ds = names.map((n) => DAYS[n.toLowerCase()]);
  if (ds.some((d) => d === undefined)) return null;
  if (!range) return ds;
  const out = [ds[0]];
  while (out[out.length - 1] !== ds[1]) out.push((out[out.length - 1] + 1) % 7);
  return out;
}

/** Each week day's hours from one row, undefined for a day the row does not name; null when any part is not understood. */
export function week(row: HoursRow): (Day | undefined)[] | null {
  const out: (Day | undefined)[] = Array(7).fill(undefined);
  for (const part of `${row.regular},${row.weekend}`.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)) {
    if (part === "Secured 24Hrs") {
      out.fill("secured");
      continue;
    }
    const m = /^(\S+) (?:(\d\d)(\d\d)-(\d\d)(\d\d)|Secured)$/.exec(part), ds = m && days(m[1]);
    if (!m || !ds) return null;
    for (const d of ds) out[d] = m[2] ? { open: +m[2] * 60 + +m[3], close: +m[4] * 60 + +m[5] } : "secured";
  }
  return out;
}

/** A row that gives the parts of a building hours of their own, a line each, as one row a part (Science B: "Inner Core M-F 0600-1900\nOuter
 *  Core M-F 0600-2200", "Sat/Sun 0600-1900 (outer core only)"): the parts its weekend is not for are secured then. Any other row as it is. */
export function parts(row: HoursRow): HoursRow[] {
  const each = row.regular.split("\n").map((s) => /^(.+ core) (.+)$/i.exec(s)), only = /^(\S+) (\S+) \((.+) only\)$/.exec(row.weekend);
  if (!only || !each.every((m) => m !== null)) return [row];
  return each.map(([, part, regular]) => ({ ...row, door: part, regular, weekend: `${only[1]} ${part.toLowerCase() === only[3].toLowerCase() ? only[2] : "Secured"}` }));
}

/** The row's own words, for when it is not read. */
export const printed = (row: HoursRow) => [row.regular, row.weekend].join(" · ").replace(/\n/g, " · ");

/** Calgary's time zone for Intl: UTC-6 all year since 2026 (the sign is POSIX's). Not "America/Edmonton": browsers with older
 *  time zone data still put it an hour early in winter (as events/read.ts UTC_OFFSET). */
export const CAMPUS_TZ = "Etc/GMT+6";

/** Campus (Calgary) wall time of a moment, "YYYY-MM-DDTHH:MM", as date-time fields take it. Without Intl: a page's first use of that reads
 *  the browser's language data, up to 0.1 s of a phone's start. */
export const campusIso = (at: Date): string => new Date(+at - 6 * 3600e3).toISOString().slice(0, 16);

/** The moment a campus wall time "YYYY-MM-DDTHH:MM" names: campusIso's inverse. */
export const fromCampusIso = (iso: string) => new Date(`${iso}:00-06:00`);

/** A moment as said at `at`, in campus time: "07:00" on the same day, "Mon 07:00" within a week of it, else "Tue Jan 5 07:00". */
export function momentSay(t: Date, at: Date): string {
  const iso = campusIso(t), days = Math.abs(Date.parse(iso.slice(0, 10)) - Date.parse(campusIso(at).slice(0, 10))) / 864e5;
  if (!days) return iso.slice(11);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: CAMPUS_TZ, weekday: "short", ...(days > 6 && { month: "short", day: "numeric" }) }).format(t);
  return `${day.replace(",", "")} ${iso.slice(11)}`;
}

/** Week day and minutes past midnight on campus (Calgary), wherever the device is. */
export function campusClock(now = new Date()): { day: number; min: number } {
  const iso = campusIso(now);
  return { day: new Date(iso.slice(0, 10)).getUTCDay(), min: +iso.slice(11, 13) * 60 + +iso.slice(14) };
}
