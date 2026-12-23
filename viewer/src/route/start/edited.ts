// The route on screen with another start, or one stop more (App.tsx, from the start and stop picker).
import { hitKey, type BuildingRef, type Spot } from "../../ui/store.ts";

/** What `picked` makes of the route, `at` being where it is walked from and to (actions.ends). Null: nothing to change, it is a stop already. */
export function edited(edit: "start" | "stop", route: { from: Spot; stops: Spot[] }, picked: Spot | BuildingRef, at: { from: Spot; stops: Spot[] }): { from: Spot; stops: Spot[] } | null {
  if (edit === "start") return { from: at.from, stops: route.stops };
  return route.stops.some((x) => hitKey(x) === hitKey(picked)) ? null : { from: route.from, stops: [...route.stops, at.stops[0]] };
}
