// What the map showed before something opened over it (a route, or a place's card over a route or over a search's pins), so that
// closing that puts it back: the pick, its floor, the pins and the camera.
import type { cameraModes } from "../../camera/cameraModes";
import { ui, type Spot, type UIState } from "../../ui/store.ts";

/** `over`: what the place in it had opened over itself. */
interface View extends Pick<UIState, "place" | "shown" | "floor" | "topDown"> { building: string | null; routed: boolean; at: ReturnType<typeof cameraModes>["at"]; over: Over | null }
interface Over { place: Spot; was: View }

interface Hooks {
  cam: Pick<ReturnType<typeof cameraModes>, "at" | "fly" | "look">;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  pickSpot(s: Spot): void;
  /** Pins a search's spots again. */
  pin(spots: Spot[]): void;
}

const MS = 600;
/** look()'s distance for a size of 1 (camera/topDown.ts offset). */
const LOOK = Math.hypot(0.9, 0.7);

export function mapBefore({ cam, select, showFloor, pickSpot, pin }: Hooks) {
  let over: Over | null = null, route: View | null = null;
  /** `over` while its place is the one picked. */
  const mine = () => (over && over.place === ui.get().place ? over : null);
  function now(): View {
    const { place, shown, building, floor, topDown, route } = ui.get();
    return { place, shown, building: building?.id ?? null, floor, topDown, routed: !!route, at: cam.at, over: mine() };
  }
  function put(v: View) {
    if (v.shown && !ui.get().shown) pin(v.shown.open ?? v.shown.spots), ui.set({ shown: v.shown });
    if (v.place) pickSpot(v.place), ui.set({ place: v.place }); // the same one: a room picked again loses its note
    else {
      select(v.building, false);
      if (v.floor) showFloor(v.floor);
    }
    over = v.over;
    const { topDown, headingUp } = ui.get(), { pos, target } = v.at;
    // switched between 2D and 3D since, or turning with the phone: the same spot from as far, at the tilt and turn of now
    if (topDown !== v.topDown || headingUp) cam.look(target, pos.distanceTo(target) / LOOK, MS);
    else cam.fly(pos, target, MS);
  }
  return {
    /** Before a place is picked; call what it returns once it is. */
    place() {
      const { place, route, shown } = ui.get(), was = place ? mine()?.was : route || shown ? now() : undefined;
      return () => void (over = was ? { place: ui.get().place!, was } : null);
    },
    /** Closes the place's card and puts back what it opened over; false when that was nothing, or is gone. */
    closePlace(): boolean {
      const was = mine()?.was, { route, shown } = ui.get();
      if (!was || (was.routed ? !route : !shown)) return false;
      put(was);
      return true;
    },
    /** Before a route is asked for: one found in place of another keeps what the first opened over. */
    route: () => void (ui.get().route || (route = now())),
    /** What the route opened over is not to come back: the user went on to something else from it. */
    forget: () => void (route = null),
    /** The route is gone: back to what it opened over, unless something else was opened meanwhile. */
    routeClosed() {
      const was = route, { place, shown } = ui.get();
      route = null;
      if (was && !place && !shown) put(was);
    },
  };
}
