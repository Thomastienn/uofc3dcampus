// What is on: the events of today and of each of the six days after it, then the later ones, and the words of their headings and rows. Pure.
import { dayOf, groupDates, isOn, isToday, onDate, type Listed } from "./events.ts";
import { UTC_OFFSET, type CampusEvent, type Perk } from "./read.ts";

const HOUR = 3600e3, DAY = 24 * HOUR, DAYS = 7;

/** Events under one heading. name: a day, or the heading itself. */
export type Part = [name: string, events: Listed[]];
/** days: today and the six after it, an event on each day it has a date, once a day. later: those after them, each once, at its next date. running: on for days or
 *  months, with no hours of its own given: under the rest, and not counted as today's. today: the first of days. each: every event once, whatever it is picked by. */
export interface Week { days: Part[]; today: Listed[]; later: Listed[]; running: Listed[]; each: Listed[] }
/** events: joinFeeds' at `now`, soonest first. */
export const whatsOn = (events: Listed[], now: number): Week => split(groupDates(events), now);
/** Those of w with perk p, a repeating event only at its dates that have it. */
export const withPerk = (w: Week, p: Perk, now: number): Week => split(w.each, now, p);

const bySoonest = (a: Listed, b: Listed) => a.start - b.start || a.end - b.end;
const runs = (e: CampusEvent, now: number) => e.start <= now && e.end - e.start > DAY;
/** Shorter, and past midnight it is still that evening's. */
const isLong = (e: CampusEvent) => e.end - e.start >= 12 * HOUR;
function split(each: Listed[], now: number, perk?: Perk): Week {
  const dates = each.map((e) => [e, ...e.later.map((x) => onDate(e, x))].filter((x) => !perk || x.perks?.includes(perk)));
  const days = Array.from({ length: DAYS }, (_, i): Part => {
    const at = now + i * DAY, day = dayOf(at), isThen = (x: Listed) => !runs(x, now) && isToday(x, at) && (!i || isLong(x) || dayOf(x.start) === day);
    return [day, dates.flatMap((xs) => xs.find(isThen) ?? []).sort(bySoonest)];
  });
  const next = dates.flatMap(([x]) => x ?? []).sort(bySoonest);
  return { days, today: days[0][1], later: next.filter((x) => dayOf(x.start) > days[DAYS - 1][0]), running: next.filter((x) => runs(x, now)), each };
}

export const LATER = "Later";
/** What the list of w has, in its order. */
export function partsOf(w: Week): Part[] {
  const all: Part[] = [...w.days, [LATER, w.later], ["Running for a while", w.running]];
  return all.filter(([, es]) => es.length);
}

const say = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
/** A part's heading: "Today", "Tomorrow", "Friday, January 15", "Later". */
export const heading = (name: string, now: number) =>
  (!/^\d/.test(name) ? name : name === dayOf(now) ? "Today" : name === dayOf(now + DAY) ? "Tomorrow" : say(name, { weekday: "long", month: "long", day: "numeric" }));

const date = (day: string) => say(day, { month: "short", day: "numeric" }), time = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(11, 16);
/** The left of a row, two short lines: when the event is on `day`, "17:00" over "to 19:00", "Now" over "until 16:00", "All day". An end on another day is that day. */
export function when(e: CampusEvent, now: number, day = dayOf(e.start)): [string, string?] {
  const first = dayOf(e.start), last = dayOf(Math.max(e.start, e.end - 1)), end = last > day && isLong(e) ? date(last) : time(e.end);
  if (runs(e, now)) return [date(last), "last day"];
  if (e.missing === "time") return ["Time", "not given"];
  if (e.allDay) return last > day ? ["All day", `to ${end}`] : ["All day"];
  if (isOn(e, now)) return e.missing ? [time(e.start), "started"] : ["Now", `until ${end}`];
  const from = first < day ? date(first) : time(e.start);
  return e.end > e.start ? [from, `to ${end}`] : [from];
}
/** The left of a later event's row: "Jan 20" over "Wed", or over its year when that is a year or more ahead. */
export function dateOf(e: CampusEvent, now: number): [string, string] {
  const day = dayOf(e.start), today = dayOf(now), isFar = day >= `${+today.slice(0, 4) + 1}${today.slice(4)}`;
  return [date(day), isFar ? day.slice(0, 4) : say(day, { weekday: "short" })];
}

/** "5 events" */
export const count = (n: number) => `${n} ${n === 1 ? "event" : "events"}`;
/** The Events button: "3 events today", "1 event this week", or "Events". */
export function buttonText({ today, days }: Week): string {
  const week = days.reduce((n, [, es]) => n + es.length, 0);
  return today.length ? `${count(today.length)} today` : week ? `${count(week)} this week` : "Events";
}
