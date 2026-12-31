// What is on: the events of today, of the week ahead and after it, each once. Pure.
import { groupDates, isToday, timeText, type Listed } from "./events.ts";
import type { CampusEvent } from "./read.ts";

const DAY = 864e5, WEEK = 7 * DAY;

/** running: on for days or months, with no hours of its own given: under the rest, and not counted as today's. */
export interface Week { today: Listed[]; week: Listed[]; later: Listed[]; running: Listed[] }
/** events: joinFeeds' at `now`, soonest first. */
export function whatsOn(events: Listed[], now: number): Week {
  const each = groupDates(events), running = each.filter((e) => e.start <= now && e.end - e.start > DAY), rest = each.filter((e) => !running.includes(e));
  const today = rest.filter((e) => isToday(e, now)), ahead = rest.filter((e) => !today.includes(e)), soon = (e: Listed) => e.start < now + WEEK;
  return { today, week: ahead.filter(soon), later: ahead.filter((e) => !soon(e)), running };
}

/** When an event is, as its row says it under a heading that says Today: "Until 16:00", "17:00 to 19:00", "Started 12:00", "All day"; another day keeps
 *  its name: "Tomorrow 09:00 to 11:00". */
export function rowTime(e: CampusEvent, now: number): string {
  const say = timeText(e, now).replace(/^(On now|Today),? (?!to )/, "").replace(", end not given", "").replace("–", " to ");
  return say[0].toUpperCase() + say.slice(1);
}

/** The Events button: "3 events today", "1 event this week", or "Events". */
export function buttonText({ today, week }: Week): string {
  const [n, when] = today.length ? [today.length, "today"] : [week.length, "this week"];
  return n ? `${n} ${n === 1 ? "event" : "events"} ${when}` : "Events";
}
