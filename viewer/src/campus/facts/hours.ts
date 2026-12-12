// Reads the Campus Security hours list's strings as printed ("M-F 0600-1900", "Sat/Sun Secured", "Sat 0600-1700, Sun
// Secured") into today's line. A string that is not fully understood is never half-read: the row shows as printed.
// The list is the regular week only: holidays have their own column, kept in the data and not read here. Pure.
import type { Changed } from "./changed.ts";

/** One row of the list for a building (data/building_info.json): the whole building, or one named door. */
export interface HoursRow { place: string; door: string | null; regular: string; weekend: string; changed?: Changed<{ regular: string; weekend: string }> }

/** A day's hours in minutes from midnight, or secured (card access only) all day. */
type Day = { open: number; close: number } | "secured";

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

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
/** The row's own words, for when it is not read. */
export const printed = (row: HoursRow) => [row.regular, row.weekend].join(" · ").replace(/\n/g, " · ");

/** Today's line for one row on week day `day` (0 Sunday) at `min` minutes past midnight, and whether it is open then
 *  (null: not known). A row not understood, or silent about today, gives its printed words. */
export function today(row: HoursRow, day: number, min: number): { text: string; open: boolean | null } {
  const d = week(row)?.[day];
  if (!d) return { text: printed(row), open: null };
  if (d === "secured") return { text: "Secured today", open: false };
  return { text: `Open today ${hhmm(d.open)}-${hhmm(d.close)}`, open: min >= d.open && min < d.close };
}

/** A building's lines for today: one when every row says the same, else one per door ("Building" for the row with no door). */
export function todayLines(rows: HoursRow[], day: number, min: number): { door: string | null; text: string; open: boolean | null }[] {
  const all = rows.map((r) => ({ door: r.door ?? "Building", ...today(r, day, min) }));
  return all.every((l) => l.text === all[0].text) ? all.slice(0, 1).map((l) => ({ ...l, door: null })) : all;
}

/** Campus (Calgary) wall time of a moment, "YYYY-MM-DDTHH:MM", as date-time fields take it. */
export function campusIso(at: Date): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** The moment a campus wall time "YYYY-MM-DDTHH:MM" names: campusIso's inverse. The offset is read twice, the second time
 *  at the moment found, so a time just past a daylight saving switch gets its own offset. */
export function fromCampusIso(iso: string): Date {
  const wall = Date.parse(`${iso}:00Z`), off = (t: number) => Date.parse(`${campusIso(new Date(t))}:00Z`) - t;
  return new Date(wall - off(wall - off(wall)));
}

/** Week day and minutes past midnight on campus (Calgary), wherever the device is. */
export function campusClock(now = new Date()): { day: number; min: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Edmonton", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(now).map((x) => [x.type, x.value]));
  return { day: DAYS[p.weekday.toLowerCase()], min: +p.hour * 60 + +p.minute };
}
