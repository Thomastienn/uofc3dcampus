// Someone's classes as a calendar file. Written on their device: their calendar app reminds them, as a web page that is closed cannot. Read:
// the one the student portal gives, or one written here on another device. Pure.
import { closureDays, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import { esc, fold } from "../../dates/ics.ts";
import { DAY_NO, plusDays } from "../courses.ts";
import type { Row } from "./mine.ts";

/** Minutes before a class its reminder comes. */
export const REMIND = 15;
const DAY: Record<string, string> = { Mo: "MO", Tu: "TU", We: "WE", Th: "TH", Fr: "FR", Sa: "SA", Su: "SU" };
const KIND: Record<string, string> = { LEC: "lecture", LAB: "lab", TUT: "tutorial", SEM: "seminar" };
export const nameOf = ({ m, s }: Row) => `${m.subject} ${m.number} ${KIND[s.component] ?? s.component}`;

/** place: a building's name and its link here, by code. Times carry no zone, so they are the clock's on campus on any device. */
export function classesIcs(rows: Row[], a: AcademicDates | null, place: (code: string) => { name: string; url: string }, made: string): string {
  const off = [...closureDays(a), ...(a?.breaks ?? []).flatMap(({ from, to = from }) => { const out: string[] = []; for (let d = from; d <= to; d = plusDays(d, 1)) out.push(d); return out; })];
  // the schedule lists a meeting twice where it has two teachers
  const once = (r: Row) => [...new Map(r.s.meetings.map((m) => [[m.days, m.start, m.end, m.from, m.to].join(), m])).values()];
  const events = rows.flatMap((r) => once(r).flatMap((m, i) => {
    if (!m.days || !m.start || !m.end || !m.from || !m.to) return [];
    const days = m.days.match(/../g)!, on = (d: string) => days.some((x) => DAY_NO[x] === new Date(d + "T00:00Z").getUTCDay()), at = (d: string, t: string) => `${d.replaceAll("-", "")}T${t.replace(":", "")}00`;
    let first = m.from;
    while (first <= m.to && (!on(first) || off.includes(first))) first = plusDays(first, 1);
    if (first > m.to) return [];
    const where = r.m.at ? place(r.m.at) : null, skip = [...new Set(off)].filter((d) => d > first && d <= m.to! && on(d)).sort();
    return [
      "BEGIN:VEVENT", `UID:${r.m.term}-${r.m.nbr}-${i}@campusfinder`, `DTSTAMP:${made.replaceAll("-", "")}T000000Z`,
      `DTSTART:${at(first, m.start)}`, `DTEND:${at(first, m.end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => DAY[d]).join(",")};UNTIL=${at(m.to, "23:59")}`,
      ...(skip.length ? [`EXDATE:${skip.map((d) => at(d, m.start!)).join(",")}`] : []),
      `SUMMARY:${esc(nameOf(r))}`, ...(where ? [`LOCATION:${esc(where.name)}`, `URL:${where.url}`, `DESCRIPTION:${esc(`On the map: ${where.url}`)}`] : []),
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(nameOf(r))}`, `TRIGGER:-PT${REMIND}M`, "END:VALARM", "END:VEVENT",
    ];
  }));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//campusfinder//my classes//EN", "X-WR-CALNAME:My classes", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

/** One event of a calendar file: its first day and start ("2027-01-11", "10:00"), and text, its other words for readPaste. */
export interface Event { on: string; start: string; uid: string; title: string; place: string; text: string }

/** A calendar file's events; null for any other text. */
export function icsEvents(file: string): Event[] | null {
  if (!/^\s*BEGIN:VCALENDAR/.test(file)) return null;
  return file.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1).flatMap((event) => {
    const at = event.match(/^DTSTART[^:\r\n]*:(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/m), of = (key: string) => event.match(new RegExp(`^${key}(?:;[^:\\r\\n]*)?:(.*)`, "m"))?.[1].replace(/\\n/gi, "\n").replace(/\\(.)/g, "$1").trim() ?? "";
    if (!at) return [];
    const uid = of("UID"), title = of("SUMMARY"), place = of("LOCATION");
    // the UID of a file written here holds the class number
    return [{ on: at.slice(1, 4).join("-"), start: `${at[4]}:${at[5]}`, uid, title, place, text: [title, uid, of("DESCRIPTION"), place].join("\n") }];
  });
}
