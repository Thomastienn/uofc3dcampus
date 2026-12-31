// What is open: the one clock it is asked for, and a building's or spot's hours from the data files the store holds.
import { sceneDate } from "../../../life/clock.ts";
import { isLibrary } from "../../../libraryhours/map.ts";
import { libraryAt, type Live } from "../../../libraryhours/place.ts";
import type { UnitState } from "../../../libraryhours/state.ts";
import { buildingOf, isSpot, ui, type Hit, type Spot } from "../../../ui/store.ts";
import { osmState } from "../openNow.ts";
import { factOf, shownHours } from "../osmFacts.ts";
import { academicDay } from "./academic.ts";
import type { Pace } from "../../../route/prefs.ts";
import { eta, isDated, stateAt, type OpenState } from "./closed.ts";
import { outletAt, PLACES } from "./dining.ts";

/** The one clock for what is open: routes, the closed tint and Nearest. The planned leaveAt, else now (or ?time= / ?date=). */
export const routeClock = () => (ui.get().leaveAt !== null ? new Date(ui.get().leaveAt!) : sceneDate(location.search));
/** A building's hours rows (campus/facts/hours/closed.ts stateAt takes them); undefined until facts load or when it has none. */
export const hoursOf = (b: string) => ui.get().facts?.buildings[b]?.hours;
/** The rows a walk into a building goes by: the main entrance's alone where the list gives that its own, as another door may be open when it is not
 *  (Physical Plant's deliveries), else all. */
export function wayInHours(b: string) {
  const rows = hoursOf(b), main = rows?.filter((r) => r.door?.startsWith("Main Entrance"));
  return main?.length ? main : rows;
}
/** Whether a building is closed for someone who leaves at `leave` and gets to its door after this walk (route/reach/search.ts reachSteps). */
export function closedOnArrival(leave: Date, pace: Pace) {
  const now = new Map<string, OpenState>();
  return (b: string, meters: number, seconds: number) => {
    const s = now.get(b) ?? stateAt(wayInHours(b), leave), there = eta(leave, { meters, seconds }, pace);
    now.set(b, s);
    return (s.until && there >= s.until ? stateAt(wayInHours(b), there) : s).state === "closed";
  };
}
/** A spot's food outlet (data/dining.json), if it is one. */
export function outletOf(s: Spot) {
  const id = "kind" in s ? s.placeId : undefined;
  return id ? ui.get().dining?.outlets.find((x) => PLACES[x.location.commerceAttributes.url_key]?.includes(id)) : undefined;
}
/** The hours a place's own page prints (map/places/places.ts Service). */
export const pageHours = (s: Spot) => ("kind" in s ? s.service?.hours : undefined);
/** The hours OpenStreetMap has for a spot, where no better source has them. */
export function mappedHours(s: Spot) {
  const b = buildingOf(s), own = !!pageHours(s) || !!outletOf(s) || ("kind" in s && !!s.placeId && isLibrary({ placeId: s.placeId }));
  return shownHours(factOf(ui.get().osm, s), { own, building: !!b && !!hoursOf(b)?.length });
}
/** A building's hours at `at`: its library's own when they are read live, else the building's. */
const buildingAt = (b: string, at: Date): ReturnType<typeof openAt> => ({ ...(libraryAt({ building: b }, at) ?? stateAt(hoursOf(b), at)), building: true });
/** The hours at `at` of anything search lists. */
export const hitAt = (h: Hit, at: Date) => (isSpot(h) ? openAt(h, at) : buildingAt(h.id, at));
/** A spot's hours at `at`: the library's own when it is one of the library's units (libraryhours/map.ts) and its live hours are
 *  in, else its food outlet's (data/dining.json) where it lists that day, else those its own page prints (`page`), else its own on OpenStreetMap (`osm`; `capped`: until its building closes) while its building is open, else its building's (TFDL's: the library's too), unless that is `inside` (the user is in it already:
 *  leaving is free); unknown outdoors. In a building closed by its list's dated words, such as over a holiday, a place's regular hours do not count. A place
 *  with hours of its own that is shut with its building opens again when both do. `label`: a special period that closes the outlet ("Block Week"); `live`: the library read. */
export function openAt(s: Spot, at: Date, inside?: string): OpenState & Partial<UnitState> & { label?: string | null; building?: boolean; osm?: boolean; page?: boolean; capped?: boolean; live?: Live } {
  const lib = "kind" in s && s.placeId ? libraryAt({ placeId: s.placeId }, at) : undefined;
  if (lib) return lib;
  const b = buildingOf(s), door = b ? buildingAt(b, at) : undefined;
  const shut = door?.state === "closed" && !door.live && isDated(hoursOf(b!), at);
  const around: ReturnType<typeof openAt> = door && b !== inside ? door : { state: "unknown", until: null };
  const sold = outletOf(s), sells = (t: Date) => outletAt(sold!.location.aemAttributes.hoursOfOperation.schedule, t);
  const o = sold && sells(at).state !== "unknown", page = pageHours(s), written = page ?? mappedHours(s);
  const own = (t: Date): OpenState & { label?: string | null } => o ? sells(t)
    : written ? osmState(written, t, (d) => academicDay(ui.get().academic, d).kind === "closure") : { state: "unknown", until: null };
  const mine = own(at), from = o ? {} : page ? { page: true } : { osm: true };
  if (mine.state === "unknown") return around;
  const closed = shut ? door : !o && around.state === "closed" ? around : null;
  if (closed) {
    const then = closed.until && own(closed.until), capped = then?.state === "open";
    const until = capped ? closed.until : then?.until ?? (mine.state === "closed" ? mine.until : null);
    return shut || mine.state === "open" ? { ...closed, until } : { ...mine, ...from, capped, until };
  }
  // in a building that closes first, the place does too
  const capped = !o && mine.state === "open" && !!around.until && (!mine.until || around.until < mine.until);
  return { ...mine, ...from, capped, until: capped ? around.until : mine.until };
}
