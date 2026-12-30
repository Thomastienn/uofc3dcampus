// When an event is, as its row in What's on says it: the heading over it already says Today.
import { timeText } from "./events.ts";
import type { CampusEvent } from "./read.ts";

/** "Until 16:00", "17:00 to 19:00", "Started 12:00", "All day"; another day keeps its name: "Tomorrow 09:00 to 11:00". */
export function rowTime(e: CampusEvent, now: number): string {
  const say = timeText(e, now).replace(/^(On now|Today),? (?!to )/, "").replace(", end not given", "").replace("–", " to ");
  return say[0].toUpperCase() + say.slice(1);
}
