// How closed buildings look on the map: a closed tint on the buildings a route goes round or can't get into.
// The "Open now" map mode colours every building (campus/modes/).
import * as THREE from "three";
import type { Stage } from "../stage";
import { ui, type UIState } from "../ui/store.ts";

/** Multiplied into a closed building's colours: darker as well as red, so it reads without telling red from green. */
const TINT = new THREE.Color(0.85, 0.3, 0.28);

/** The buildings tinted closed: the ones the route goes round (`shut`) or gets to when closed (its "closed" warnings, the
 *  destination's too). */
export const closedOn = (route: UIState["route"]) =>
  new Set([...(route?.shut ?? []), ...(route?.warnings ?? []).filter((w) => w.kind === "closed").map((w) => w.b)]);

/** Tints exteriors (campus/exterior.ts tint, which skips a building with no model yet: load() runs once they are in). */
export function closedLook(st: Stage, tint: (code: string, c: THREE.Color | null) => boolean) {
  let key = "";
  const tinted = new Set<string>();
  /** Bring the tints to the route now; cheap when nothing changed. */
  function update() {
    const { route } = ui.get(), want = closedOn(route), k = [...want].join("|");
    if (k === key) return;
    key = k;
    let changed = false;
    for (const b of new Set([...tinted, ...want])) {
      changed = tint(b, want.has(b) ? TINT : null) || changed;
      if (want.has(b)) tinted.add(b);
      else tinted.delete(b);
    }
    if (changed) st.redraw();
  }
  ui.subscribe(update);
  return {
    /** Once the exterior models are in: tint them. */
    load() {
      key = "";
      update();
    },
  };
}
