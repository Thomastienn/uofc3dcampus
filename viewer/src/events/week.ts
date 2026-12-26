// What is on: the events of today and of the week ahead, each once, or the next few when the week has none. Pure.
import { groupDates, isToday, type Listed } from "./events.ts";

const DAY = 864e5, WEEK = 7 * DAY;
/** Listed when the week is empty, as over a break. */
const NEXT = 10;

/** running: on for days or months, with no hours of its own given: under the rest, and not counted as today's. */
export interface Week { today: Listed[]; week: Listed[]; next: Listed[]; running: Listed[] }
/** events: joinFeeds' at `now`, soonest first. */
export function whatsOn(events: Listed[], now: number): Week {
  const each = groupDates(events), running = each.filter((e) => e.start <= now && e.end - e.start > DAY), rest = each.filter((e) => !running.includes(e));
  const today = rest.filter((e) => isToday(e, now)), week = rest.filter((e) => !today.includes(e) && e.start < now + WEEK);
  return { today, week, next: today.length || week.length ? [] : rest.slice(0, NEXT), running };
}

/** The Events button: "3 events today", "1 event this week", or "Events". */
export function buttonText({ today, week }: Week): string {
  const [n, when] = today.length ? [today.length, "today"] : [week.length, "this week"];
  return n ? `${n} ${n === 1 ? "event" : "events"} ${when}` : "Events";
}
