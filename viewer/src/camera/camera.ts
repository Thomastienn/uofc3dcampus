import type { Vector3 } from "three";

/** Camera modes: the map (MapControls), a flight easing the map camera to a framed spot, the route's walk and follow views, and the drone. */
export type Mode = "map" | "flight" | "walk" | "follow" | "drone" | "explore";
/** look: frame a spot; arrive: the flight ends (or a look jumps); input: the user takes the map camera;
 *  map/walk/follow: the route view picked; drone/land: the keyboard flight switched on or off; esc: the Esc key. */
export type CameraEvent = "look" | "arrive" | "input" | "map" | "walk" | "follow" | "drone" | "land" | "esc" | "explore";

/** What a mode does with the camera: it gets the frames and input only while active. */
export interface ModeHandler {
  /** Set up, after the map camera is saved or restored and the scene has switched over. */
  enter?(): void;
  leave?(): void;
  /** Place the camera for a frame dt seconds after the last (capped at 0.1 s). */
  frame?(dt: number): void;
  /** Right-drag (touch: any drag) by dx, dy radians. Modes without it leave the pointer to MapControls. */
  turn?(dx: number, dy: number): void;
  wheel?(e: WheelEvent): void;
  /** keydown (not Esc, not in a text field) and keyup. */
  key?(e: KeyboardEvent): void;
  /** True when the mode used this Esc up; else it leaves the mode. */
  esc?(): boolean;
  /** The window lost focus: keyup will not come. */
  blur?(): void;
  /** A click on the map (not the end of a drag). */
  click?(e: MouseEvent): void;
  /** Frame a spot: `pos` is the camera position look() picked; ms > 0 eases there. */
  look?(pos: Vector3, ms: number): void;
}

/** Modes where MapControls drives the camera; the others save the map camera on entry and give it back on return. */
export const free = (m: Mode) => m === "map" || m === "flight";
const route = (m: Mode) => m === "walk" || m === "follow";

function target(m: Mode, e: CameraEvent): Mode {
  switch (e) {
    case "look": return free(m) ? "flight" : m;
    case "arrive": case "input": return m === "flight" ? "map" : m;
    case "map": return route(m) || m === "explore" ? "map" : m;
    case "walk": case "follow": case "drone": case "explore": return e;
    case "land": return m === "drone" ? "map" : m;
    case "esc": return free(m) ? m : "map";
  }
}

/** Modes an event steps through from m, the new mode last; empty when it does not apply.
 *  Walk or follow to drone and back go through the map, so the map camera is back before the next mode saves it. */
export function steps(m: Mode, e: CameraEvent): Mode[] {
  const to = target(m, e);
  if (to === m) return [];
  return !free(m) && !free(to) && !(route(m) && route(to)) ? ["map", to] : [to];
}
