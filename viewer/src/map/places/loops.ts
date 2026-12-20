// The university's named walking and running loops (data/loops.json, scripts/build_loops.py): found in search by name, and
// drawn on the map while their card is open.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { along } from "../../osm/elements.ts";
import type { Stage } from "../../stage";
import { ui, type PoiRef } from "../../ui/store.ts";
import type { Credit } from "./amenities.ts";

/** data/loops.json. km: the source's length; path: [x, z] world metres, its last point the first. */
export interface Loops { credits: Credit[]; loops: { name: string; km: number; path: [number, number][] }[] }

/** A loop as a map place, at its point nearest the middle of campus (the world origin): where its pin stands and Directions go. */
export function loopRef({ name, km, path }: Loops["loops"][number]): PoiRef {
  const [x, z] = path.reduce((a, b) => (Math.hypot(...b) < Math.hypot(...a) ? b : a));
  return { kind: "loop", name, sub: `Walking and running loop · ${km} km long`, x, z, path, credit: "Walking and running routes" };
}

/** The line follows the hills at this step (m), this far over the ground. */
const STEP = 15, LIFT = 0.3;
/** The camera goes no further out than this view (m across; stage.ts maxDistance). */
const WIDEST = 3500;

/** Draws the picked loop: the route line's orange in a white casing, so it does not read as directions. look: frame a spot, `size` m across. */
export function loopLine(st: Stage, look: (at: THREE.Vector3, size: number) => void) {
  const over = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false }; // over the buildings, as a route
  const mats = [new LineMaterial({ ...over, color: 0xffffff, linewidth: 9 }), new LineMaterial({ ...over, color: 0xc2410c, linewidth: 5 })];
  const group = new THREE.Group();
  st.scene.add(group);
  let shown: PoiRef["path"];
  ui.subscribe(() => {
    const { place, explore, walk } = ui.get();
    // at eye level it would show through every wall
    const path = place && "kind" in place && !explore && walk?.view !== "walk" ? place.path : undefined;
    if (path === shown) return;
    shown = path;
    (group.children[0] as Line2 | undefined)?.geometry.dispose();
    group.clear();
    if (path) {
      const line = new LineGeometry().setPositions(along(path.flat(), STEP).flatMap(([x, z]) => [x, st.y(x, z) + LIFT, z]));
      mats.forEach((m, i) => (group.add(new Line2(line, m)), (group.children[i].renderOrder = 7 + i))); // the casing first
    }
    st.redraw();
  });
  return {
    /** Brings all of p's line into view; whether it has one. */
    frame({ path }: PoiRef): boolean {
      if (!path) return false;
      const box = new THREE.Box3().setFromPoints(path.map(([x, z]) => new THREE.Vector3(x, st.y(x, z), z)));
      const { x, z } = box.getSize(new THREE.Vector3());
      look(box.getCenter(new THREE.Vector3()), Math.min(WIDEST, Math.max(x / Math.min(1, st.camera.aspect), z) * 1.4)); // a phone is narrow
      return true;
    },
  };
}
