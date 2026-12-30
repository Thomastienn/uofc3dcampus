// The academic dates as an iCalendar file, for a calendar app to follow: it asks again by itself, so a date the Registrar
// moves also moves there. Pure.
import { addDays } from "../booking/slots.ts";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { dateRows, KINDS, type Kind } from "./list.ts";

export const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&");
const stamp = (d: string) => d.replaceAll("-", "");
/** Lines of at most 75 bytes, as the format wants; a character is never cut in two. */
export function fold(line: string): string {
  let out = "", n = 0;
  for (const c of line) {
    const size = new TextEncoder().encode(c).length;
    if (n + size > 75) (out += "\r\n "), (n = 1);
    (out += c), (n += size);
  }
  return out;
}

/** Every date that has a day, of one kind when given, as all-day events. */
export function writeIcs(a: AcademicDates, kind?: Kind | null): string {
  const same = new Map<string, number>(), label = KINDS.find((k) => k.id === kind)?.label;
  const events = dateRows(a).filter((r) => r.from && (!kind || r.kind === kind)).flatMap((r) => {
    // by its words, not its day, so a moved date replaces the old one; years only tell apart entries with no term
    const name = `${r.term ?? r.from!.slice(0, 4)} ${r.text}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), nth = same.get(name) ?? 0;
    same.set(name, nth + 1);
    return [
      "BEGIN:VEVENT", `UID:${name}-${nth}@campusfinder`, `DTSTAMP:${stamp(a.fetched)}T000000Z`,
      `DTSTART;VALUE=DATE:${stamp(r.from!)}`, `DTEND;VALUE=DATE:${stamp(addDays(r.to ?? r.from!, 1))}`,
      `SUMMARY:${esc(r.term ? `${r.text} (${r.term})` : r.text)}`, `URL:${a.source}`, "TRANSP:TRANSPARENT", "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//campusfinder//academic dates//EN", `X-WR-CALNAME:UCalgary ${label ? `dates: ${label}` : "dates"}`,
    "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
