// Someone's classes as a calendar file. Written on their device: their calendar app reminds them, as a web page that is closed cannot. Read:
// the one the student portal gives, or one written here on another device. Pure.
import { closureDays, type AcademicDates } from "../../campus/facts/hours/academic.ts";
import { esc, fold } from "../../dates/ics.ts";
import { DAY_NO, instructors, plusDays, type Meeting } from "../courses.ts";
import { placed, type Row } from "./mine.ts";
import type { Place } from "./paste.ts";

/** Minutes before a class its reminder comes. */
export const REMIND = 15;
const DAY: Record<string, string> = { Mo: "MO", Tu: "TU", We: "WE", Th: "TH", Fr: "FR", Sa: "SA", Su: "SU" };
const KIND: Record<string, string> = { LEC: "lecture", LAB: "lab", TUT: "tutorial", SEM: "seminar" };
export const nameOf = ({ m, s }: Row) => `${m.subject} ${m.number} ${KIND[s.component] ?? s.component}`;

/** place: what to write of a room or building, and its link here. Times carry no zone, so they are the clock's on campus on any device. */
export function classesIcs(rows: Row[], a: AcademicDates | null, place: (p: Place) => { name: string; url?: string }, made: string): string {
  const off = [...closureDays(a), ...(a?.breaks ?? []).flatMap(({ from, to = from }) => { const out: string[] = []; for (let d = from; d <= to; d = plusDays(d, 1)) out.push(d); return out; })];
  // the schedule lists a meeting twice where it has two teachers
  const once = (r: Row) => [...new Map(r.s.meetings.map((m) => [[m.days, m.start, m.end, m.from, m.to].join(), m])).values()];
  // an event per place, where a meeting is not always in one: its days apart, and each cut where a place starts or ends
  const byPlace = (r: Row, m: Meeting) => {
    const out = new Map<string, { days: string[]; p: Place; from: string; to: string }>(), { from, to, start } = m;
    if (!from || !to || !start) return [];
    for (const d of m.days?.match(/../g) ?? []) {
      const cuts = [...new Set([from, ...(r.m.by ?? []).filter((b) => b.start === start && b.days.includes(d)).flatMap((b) => [b.on, ...(b.to < "9" ? [plusDays(b.to, 1)] : [])])])].filter((c) => c >= from && c <= to).sort();
      for (const [k, cut] of cuts.entries()) {
        const end = k + 1 < cuts.length ? plusDays(cuts[k + 1], -1) : to;
        let on = cut;
        while (new Date(on + "T00:00Z").getUTCDay() !== DAY_NO[d]) on = plusDays(on, 1);
        if (on > end) continue;
        const p = placed(r.m, on, start), key = [p.at, p.room, cut, end].join();
        out.set(key, { p, from: cut, to: end, days: [...(out.get(key)?.days ?? []), d] });
      }
    }
    return [...out.values()];
  };
  const events = rows.flatMap((r) => once(r).flatMap((m, i) => byPlace(r, m).flatMap(({ days, p, from, to }, n) => {
    if (!m.start || !m.end) return [];
    const on = (d: string) => days.some((x) => DAY_NO[x] === new Date(d + "T00:00Z").getUTCDay()), at = (d: string, t: string) => `${d.replaceAll("-", "")}T${t.replace(":", "")}00`;
    let first = from;
    while (first <= to && (!on(first) || off.includes(first))) first = plusDays(first, 1);
    if (first > to) return [];
    const where = p.at || p.room ? place(p) : null, skip = [...new Set(off)].filter((d) => d > first && d <= to && on(d)).sort();
    const about = [r.s.title, `Section ${r.s.section}`, instructors(r.s).join(", "), where?.url && `On the map: ${where.url}`].filter((x) => typeof x === "string" && x) as string[];
    return [
      "BEGIN:VEVENT", `UID:${r.m.term}-${r.m.nbr}-${i}${n ? `-${n}` : ""}@campusfinder`, `DTSTAMP:${made.replaceAll("-", "")}T000000Z`,
      `DTSTART:${at(first, m.start)}`, `DTEND:${at(first, m.end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => DAY[d]).join(",")};UNTIL=${at(to, "23:59")}`,
      ...(skip.length ? [`EXDATE:${skip.map((d) => at(d, m.start!)).join(",")}`] : []),
      `SUMMARY:${esc(nameOf(r))}`, ...(where ? [`LOCATION:${esc(where.name)}`] : []), ...(where?.url ? [`URL:${where.url}`] : []), `DESCRIPTION:${about.map(esc).join("\\n")}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(nameOf(r))}`, `TRIGGER:-PT${REMIND}M`, "END:VALARM", "END:VEVENT",
    ];
  })));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//campusfinder//my classes//EN", "X-WR-CALNAME:My classes", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

/** One event of a calendar file: its first and last day and its start ("2027-01-11", "10:00"), the days it repeats on ("MoWe"), and text, its other words for readPaste. */
export interface Event { on: string; to: string; days: string; start: string; uid: string; title: string; place: string; text: string }

/** A calendar file's events; null for any other text. */
export function icsEvents(file: string): Event[] | null {
  if (!/^\s*BEGIN:VCALENDAR/.test(file)) return null;
  return file.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1).flatMap((event) => {
    const at = event.match(/^DTSTART[^:\r\n]*:(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/m), of = (key: string) => event.match(new RegExp(`^${key}(?:;[^:\\r\\n]*)?:(.*)`, "m"))?.[1].replace(/\\n/gi, "\n").replace(/\\(.)/g, "$1").trim() ?? "";
    if (!at) return [];
    const uid = of("UID"), title = of("SUMMARY"), place = of("LOCATION");
    // the UID of a file written here holds the class number
    const on = at.slice(1, 4).join("-"), by = event.match(/^RRULE:.*BYDAY=([A-Z,]+)/m)?.[1].split(",").map((d) => d[0] + d[1].toLowerCase()).join("");
    const rule = event.match(/^RRULE:(.*)/m)?.[1], until = rule?.match(/UNTIL=(\d{4})(\d\d)(\d\d)/);
    return [{ on, to: until ? until.slice(1).join("-") : rule ? "9" : on, days: by ?? Object.keys(DAY_NO).find((d) => DAY_NO[d] === new Date(on + "T00:00Z").getUTCDay())!, start: `${at[4]}:${at[5]}`, uid, title, place, text: [title, uid, of("DESCRIPTION"), place].join("\n") }];
  });
}
