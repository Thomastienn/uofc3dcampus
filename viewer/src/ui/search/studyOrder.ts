// The study spots in the order of studyPick.ts from where the user is, for the Study list (ShownPanel.tsx).
import { academicDay } from "../../campus/facts/hours/academic";
import { campusIso } from "../../campus/facts/hours/hours";
import { openAt } from "../../campus/facts/hours/spotHours";
import { libraryHours } from "../../libraryhours/live";
import { loadPlaces } from "../../map/places/places";
import { isLive } from "../../occupancy/areas";
import { occupancy } from "../../occupancy/live";
import { PACES } from "../../route/prefs";
import { actions, buildingOf, ui, type Spot } from "../store";
import { bestFirst, seatOf, type Candidate } from "./studyPick";

/** shortcut: only this many of the nearest good ones are walked to (a search each); the rest go by DETOUR times their straight line.
 *  Walk to all once the finder takes several ends at once. */
const WALKED = 40, DETOUR = 1.4;
/** ms the library's hours and counts are waited for. */
const WAIT = 1500;
/** Once the store has an answer, or a read failed, or WAIT is over. */
const heard = (subscribe: (f: () => void) => () => void, isIn: () => boolean) => new Promise<void>((done) => {
  const end = () => (stop(), clearTimeout(timer), done()), stop = subscribe(end), timer = setTimeout(end, WAIT);
  if (isIn()) end();
});

export async function studyOrder(spots: Spot[], from: Spot, at: Date): Promise<Spot[]> {
  const [{ places }] = await Promise.all([loadPlaces(), heard(occupancy.subscribe, () => isLive(occupancy.get().data)), heard(libraryHours.subscribe, () => !!libraryHours.get())]);
  const rows = new Map(places.map((p) => [p.id, p])), { data } = occupancy.get();
  const floors = ui.get().leaveAt === null && isLive(data) ? data.rows.filter((r) => !r.depth) : []; // counts are of now, not of a planned time
  const isClosedDay = academicDay(ui.get().academic, campusIso(at).slice(0, 10)).kind === "closure", { pace } = ui.get();
  const line = (s: Spot) => ("x" in s && "x" in from ? Math.hypot(s.x - from.x, s.z - from.z) : Infinity);
  const all = spots.map((spot): Candidate & { spot: Spot } => {
    const o = openAt(spot, at), p = "kind" in spot && spot.placeId ? rows.get(spot.placeId) : undefined;
    const floor = buildingOf(spot) === "TFDL" && p?.floorId ? floors.find((r) => parseInt(r.name) === +p.floorId!.slice(-1)) : undefined;
    // printed hours say nothing of a day the university is closed
    return { spot, seat: seatOf(p?.attrs), state: o.state === "open" && isClosedDay && !o.live ? "unknown" : o.state, until: o.until, percent: floor?.percent ?? null,
      minutes: (line(spot) * DETOUR) / PACES[pace] };
  });
  const near = all.filter((c) => c.state !== "closed" && c.seat !== "poor").sort((a, b) => a.minutes! - b.minutes!).slice(0, WALKED);
  const walks = new Map((await actions.walksFrom(from, near.map((c) => c.spot), WALKED)).map(({ place, walk }) => [place, walk]));
  for (const c of near) { const w = walks.get(c.spot); c.minutes = w ? w.meters / PACES[pace] + w.seconds / 60 : null; }
  return bestFirst(all, at).map((c) => c.spot);
}
