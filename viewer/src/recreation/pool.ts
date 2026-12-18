// Reads Active Living's pool schedule, which is written by hand as HTML lists: under each kind of swim a list of days
// ("Friday, December 18"), under each day its times ("11 a.m. - 1:30 p.m. 25m *Limited Lanes") or CLOSED. Read by its tags, as
// in plain text a day and its first time run together ("December 187:30"). A list that does not read like that throws:
// half a schedule would be taken for all of it.
import { UTC_OFFSET } from "../events/read.ts";
import type { Listed, Session } from "./read.ts";
import { ROOMS } from "./rooms.ts";

/** The swims the page says anyone with a membership or a pass may join, by its headings. */
const SWIMS: [RegExp, string][] = [[/^family\b.*swim/i, "Family and lane swim"], [/\blane swim/i, "Lane swim"], [/^inflatable swim/i, "Inflatable swim"]];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const HALF_YEAR = 183 * 864e5;

/** "Friday, December 18" as "2026-12-18"; undefined for a line that starts with no weekday. The page gives no year: it is
 *  the one nearest `at`, and the weekday must fit it, so last year's page is never read as this week's. */
export function dayOf(text: string, at: number): string | undefined {
  const [, weekday, month, date] = /^(\w+)(?:,? ([a-z]+)\.? (\d{1,2})$)?/i.exec(text) ?? [];
  if (!WEEKDAYS.includes(weekday?.toLowerCase())) return undefined;
  const now = at + UTC_OFFSET, year = new Date(now).getUTCFullYear(), m = MONTHS.indexOf((month ?? "").slice(0, 3).toLowerCase());
  const day = m < 0 ? undefined : [year - 1, year, year + 1].map((y) => Date.UTC(y, m, +date)).find((t) => Math.abs(t - now) <= HALF_YEAR);
  if (day === undefined || WEEKDAYS[new Date(day).getUTCDay()] !== weekday.toLowerCase()) throw new Error(`pool schedule: "${text.slice(0, 60)}" is no day of this year`);
  return new Date(day).toISOString().slice(0, 10);
}

const minutes = (h: string, min: string | undefined, half: string) => (+h % 12) * 60 + +(min ?? 0) + (half.toLowerCase() === "p" ? 720 : 0);
const SPAN = /^(\d{1,2})(?::(\d\d))?\s*(?:([ap])\.?m\.?)?\s*[-–]\s*(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\b\.?\s*(.*)$/i;

/** "7:30 - 9:30 a.m. 25m" in minutes past midnight, and the rest of the line; undefined when it is not a time. A start without
 *  a.m. or p.m. has the end's, unless that puts it past the end ("11 - 1 p.m."). An end at 12 a.m. is the midnight after. */
export function spanOf(text: string): { from: number; to: number; rest: string } | undefined {
  const m = SPAN.exec(text);
  if (!m) return undefined;
  const to = minutes(m[4], m[5], m[6]) || 1440;
  let from = minutes(m[1], m[2], m[3] ?? m[6]);
  if (!m[3] && from >= to) from = minutes(m[1], m[2], "a");
  return from < to ? { from, to, rest: m[7] } : undefined;
}

/** "25m *Limited Lanes" as "25 m, limited lanes". */
const noteOf = (rest: string) => rest.replace(/(\d)m\b/, "$1 m").replace(/\s*\*\s*/g, ", ").replace(/^, /, "").replace("Limited Lanes", "limited lanes");

/** The page's swims. at: when it was read (ms), for the years. */
export function readPool(html: string, at: number): Listed {
  const [place] = ROOMS.pool!["Aquatic Centre"], sessions: Session[] = [], closed = new Set<string>();
  const tags = html.replace(/<!--[\s\S]*?-->|<\/?(?:strong|b|em|i|u|span|sup)\b[^>]*>/gi, "");
  let what: string | undefined, day: string | undefined, depth = 0; // of lists: days are in the first, their times in the second
  for (const [, tag, text] of tags.matchAll(/<(\/?\w+)[^>]*>([^<]*)/g)) {
    const t = tag.toLowerCase(), said = text.replace(/(?:&nbsp;|&#160;|\s)+/g, " ").trim();
    if (t === "ul") depth++;
    else if (t === "/ul") depth--;
    else if (t === "li" && depth === 1) day = undefined;
    if (!said) continue;
    if (depth === 0) what = SWIMS.find(([re]) => re.test(said))?.[1];
    else if (!what) continue;
    else if (depth === 1) day = dayOf(said, at);
    else {
      const span = spanOf(said), shut = /^closed\b/i.test(said);
      if (!day && !span && !shut) continue; // the pool's rules, further down the page, are lists too
      if (!day || (!span && !shut)) throw new Error(`pool schedule: "${said.slice(0, 60)}" was not understood`);
      if (!span) { closed.add(day); continue; }
      const midnight = Date.parse(`${day}T00:00:00Z`) - UTC_OFFSET, note = noteOf(span.rest);
      sessions.push({ place, what, start: midnight + span.from * 60e3, end: midnight + span.to * 60e3, ...(note && { note }) });
    }
  }
  if (!sessions.length && !closed.size) throw new Error("the pool schedule was not understood");
  // CLOSED under one kind of swim, with times under another that day, is not a closed pool
  for (const s of sessions) closed.delete(new Date(s.start + UTC_OFFSET).toISOString().slice(0, 10));
  return { bookings: [], sessions: sessions.sort((a, b) => a.start - b.start), closed: [...closed].sort() };
}
