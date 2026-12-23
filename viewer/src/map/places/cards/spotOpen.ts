// Whether a place in a list is open now, and what its row says besides (SpotItem.tsx).
import { factOf, osmWeek } from "../../../campus/facts/osmFacts.ts";
import { outletAt } from "../../../campus/facts/hours/dining.ts";
import { openAt } from "../../../campus/facts/hours/spotHours.ts";
import { ui, type Spot } from "../../../ui/store.ts";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** openAt, but where only the building's hours are known, the hours OpenStreetMap has for the place itself: a
 *  coffee shop that shut at 19:00 is not open for being in a building that is, nor open in one that is shut. Unread: hours past midnight, and any day not listed. */
export function spotOpen(s: Spot, at: Date): ReturnType<typeof openAt> {
  const known = openAt(s, at), hours = "kind" in s && factOf(ui.get().osm, s)?.tags.opening_hours;
  if (!hours || (known.state !== "unknown" && !known.building)) return known;
  const week = osmWeek(hours)?.week.map((d, i) => (d === "Closed" ? `${DAYS[i]} off` : /^\d/.test(d) ? `${DAYS[i]} ${d.replaceAll("–", "-").replaceAll(", ", ",")}` : ""));
  if (!week || week.some((d) => [...d.matchAll(/(\d\d:\d\d)-(\d\d:\d\d)/g)].some(([, from, to]) => to <= from))) return known;
  const own = outletAt([{ id: "", name: "", type: "standard", meal_periods: [{ meal_period: "", opening_hours: week.filter(Boolean).join("; ") }] }], at);
  return own.state === "unknown" || (own.state === "open" && known.state === "closed") ? known : own;
}

/** A row's second line and, where it has one, the distance search put in it (map/places/amenities.ts away), for the row's end. */
export function cutAway(sub: string): { sub: string; away?: string } {
  const m = /(?:^| · )(\d+ m)(?= · |$)/.exec(sub);
  return m ? { sub: sub.slice(0, m.index) + sub.slice(m.index + m[0].length), away: m[1] } : { sub };
}
