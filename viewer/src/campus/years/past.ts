// The past year on the map (UIState.year): which buildings it hides, its counted cars, and when it ends. Search, floors and routes are
// always today's, so a route, the reach map, Meet in the middle, Explore 3D or a building not there yet returns the map to today.
import { loadParking, loadYear } from "../../map/places/parking/parking.ts";
import { meet } from "../../route/meet/live.ts";
import { reach } from "../../route/reach/live.ts";
import { actions, buildingOf, ui, type UIState } from "../../ui/store.ts";
import { bridged, carSpots, dated, photoOf, stood, yearOf } from "./years.ts";

/** This year: ?date= moves the season and the hours, never the year the slider ends at. */
export const THIS_YEAR = new Date().getFullYear();

let known = new Map<string, boolean | null>(), of: unknown[] = [];
/** stood() in the year shown, worked out once per year and facts: tags ask on every camera move. */
function there(code: string): boolean | null {
  const { year, facts, buildings } = ui.get();
  if (year === null) return true;
  if (of[0] !== year || of[1] !== facts || of[2] !== buildings) (known = new Map()), (of = [year, facts, buildings]);
  if (!known.has(code)) known.set(code, stood(code, year, facts, buildings));
  return known.get(code)!;
}
/** While the years play (play.ts): the buildings not finished yet, and how far each is, 0..1. */
let works: ReadonlyMap<string, number> = new Map();
/** The building was first completed after the year shown, or is still going up: nothing of it is drawn but its site (sites.ts). */
export const gone = (code: string) => there(code) === false || works.has(code) || !!bridged(code)?.some((c) => works.has(c));
/** Its walls stand in part. */
export const rising = (code: string) => (works.get(code) ?? 0) > WALLS;
/** How far a building is when its walls start. */
export const WALLS = 0.42;
/** The year the building was first completed; null: no source gives it. */
export const came = (code: string) => yearOf(code, ui.get().facts, ui.get().buildings);
/** A past year is shown and the source does not say whether the building stood. */
export const undated = (code: string) => dated(code) && there(code) === null;

const changed: (() => void)[] = [];
/** Called when the year shown changes, or the facts come in while one is. */
export const onYear = (f: () => void) => void changed.push(f);
/** play.ts: what is going up now. */
export const setWorks = (w: typeof works) => void (works = w);
/** play.ts: a building was finished within the year shown, or its site was cleared. */
export const finished = () => changed.forEach((f) => f());

let put: ((cars: number[] | null) => Promise<void>) | undefined;
/** The parked cars' drawer (map/ground/dressing.ts): flat x, z, turn of a past year's cars, or null for today's. It
 *  comes with the scenery, which can be after a year was picked: that year's cars are asked for again. */
export const onYearCars = (f: NonNullable<typeof put>) => {
  put = f;
  const { year } = ui.get();
  if (year !== null) (bare = false), (drawn = cars(year).catch((e) => console.warn("no parked cars", e)));
};
/** The years are playing (play.ts): the cars wait for the one it rests on. bare: no car is drawn already. */
let passing = false, bare = false;
let turn = 0, drawn: Promise<void> = Promise.resolve();
async function cars(year: number | null) {
  const mine = ++turn;
  if (year === null) return (bare = false), put?.(null);
  if (!bare) (bare = true), await put?.([]); // the last year's leave at once
  if (passing) return;
  await new Promise((r) => setTimeout(r, 250)); // a drag passes many years: load the one it rests on
  if (mine !== turn) return;
  const seen = photoOf(await loadParking(), year) && (await loadYear(year));
  if (seen && mine === turn) (bare = false), await put?.(carSpots(seen));
}

/** The building the overlay has open: itself, or its room or place. */
const openIn = (s: UIState) => s.building?.id ?? (s.place ? buildingOf(s.place) : undefined);
let last: Pick<UIState, "year" | "facts"> = ui.get();
ui.subscribe(() => {
  const s = ui.get(), b = openIn(s);
  if (s.year !== null && (s.route || s.explore || (b && there(b) === false))) return ui.set({ year: null });
  if (s.year === last.year && (s.year === null || s.facts === last.facts)) return;
  if (s.year !== last.year) drawn = cars(s.year).catch((e) => console.warn("no parked cars", e));
  last = s;
  for (const f of changed) f();
});
reach.subscribe(() => reach.get().from && ui.get().year !== null && ui.set({ year: null }));
meet.subscribe(() => meet.get().on && ui.get().year !== null && ui.set({ year: null }));

/** Show a past year, or today (null); resolves once its cars are drawn. play: one of many passing by, without its cars. */
export function setYear(year: number | null, play = false) {
  const s = ui.get(), b = openIn(s), rests = passing && !play && year === s.year;
  passing = play;
  // the slider moved past the open building's year: close the building, not the year
  if (year !== null && b && stood(b, year, s.facts, s.buildings) === false) actions.selectBuilding(null);
  if (year !== null) reach.close(), meet.close();
  if (rests) drawn = cars(year).catch((e) => console.warn("no parked cars", e));
  else ui.set({ year });
  return drawn;
}
