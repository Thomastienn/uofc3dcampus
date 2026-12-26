// How closed buildings look on the map, at routeClock() (facts/hours/spotHours.ts): a closed tint on the buildings a route goes round or
// can't get into, and a steel shutter down over each entrance of a closed building (none when its hours are not known).
// The "Open now" map mode colours every building (campus/modes/).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bareMap } from "../quality.ts";
import type { Stage } from "../stage";
import { stateAt, type OpenState } from "./facts/hours/closed.ts";
import { hoursOf, routeClock } from "./facts/hours/spotHours.ts";
import { gone, onYear } from "./years/past.ts";
import { ui, type UIState } from "../ui/store.ts";

/** Multiplied into a closed building's colours: darker as well as red, so it reads without telling red from green. */
const TINT = new THREE.Color(0.85, 0.3, 0.28);

/** The buildings tinted closed: the ones the route goes round (`shut`) or gets to when closed (its "closed" warnings, the
 *  destination's too). */
export const closedOn = (route: UIState["route"]) =>
  new Set([...(route?.shut ?? []), ...(route?.warnings ?? []).filter((w) => w.kind === "closed").map((w) => w.b)]);

/** An entrance of the plans (entrances.json, bake/bake.ts), or on the model's wall (shutters.json, bake/plain.ts): world x, z, rot (+z out of the building), width, its floor's y. */
export type Entrance = [x: number, z: number, rot: number, w: number, y: number];
const OUT = 0.15; // m in front of the door: the shutter hangs outside it
/** A shutter's matrix: at the door, turned with it, as wide; `base`: the building's ground y. */
export function shutterMatrix([x, z, rot, w, y]: Entrance, base: number, m = new THREE.Matrix4()) {
  return m.compose(new THREE.Vector3(x + Math.sin(rot) * OUT, base + y, z + Math.cos(rot) * OUT),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(w, 1, 1));
}

export const REACH = 6; // m: how far from the plan's door the model's wall may stand
/** The entrance moved onto the exterior model's wall, where the shutter shows: the plans' door point is often a few metres
 *  inside the model, and its facing sometimes inward. From REACH out on each side, the wall met nearest the door wins, and the
 *  shutter faces the side it was met from. `hit`: distance from `from` along `dir` to the first wall, null for none.
 *  For the bake (bake/plain.ts): all the doors' rays took a phone 0.6 s. */
export function onWall(e: Entrance, y: number, hit: (from: THREE.Vector3, dir: THREE.Vector3) => number | null): Entrance {
  const [x, z, rot, w, fy] = e;
  let best = e, gap = Infinity;
  for (const s of [1, -1]) {
    const ox = Math.sin(rot) * s, oz = Math.cos(rot) * s, d = hit(new THREE.Vector3(x + ox * REACH, y, z + oz * REACH), new THREE.Vector3(-ox, 0, -oz));
    const out = d === null ? -Infinity : REACH - d; // the wall's distance out from the door on this side; < 0: past the door
    if (out < -1 || Math.abs(out) >= gap) continue; // a wall over 1 m past the door is another building's
    gap = Math.abs(out);
    best = [x + ox * out, z + oz * out, s > 0 ? rot : rot + Math.PI, w, fy];
  }
  return best;
}

const H = 2.5; // m, door opening height
/** A roll-down shutter 1 m wide (scaled to the door): ribbed curtain, guide rails at the sides, the roll's box on top. */
function shutterGeometry() {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const ribs = Array.from({ length: 12 }, (_, i) => box(1, 0.03, 0.07, 0, ((i + 0.5) * H) / 12, 0));
  return mergeGeometries([box(1, H, 0.04, 0, H / 2, 0), ...ribs, box(0.06, H, 0.1, -0.53, H / 2, 0), box(0.06, H, 0.1, 0.53, H / 2, 0),
    box(1.12, 0.38, 0.36, 0, H + 0.19, 0.08)]);
}

/** Tints exteriors (campus/exterior.ts tint, which skips a building with no model yet: load() runs once they are in) and draws shutters. */
export function closedLook(st: Stage, tint: (code: string, c: THREE.Color | null) => boolean) {
  let doors: Record<string, Entrance[]> = {}, mesh: THREE.InstancedMesh | null = null, key = "";
  const tinted = new Set<string>();
  /** Bring the tints and shutters to the state, clock and route now; cheap when nothing changed. */
  function update() {
    const s = ui.get(), at = routeClock(), states = new Map<string, OpenState["state"]>();
    const state = (b: string) => states.get(b) ?? (states.set(b, stateAt(hoursOf(b), at).state), states.get(b)!);
    const k = [Math.floor(at.getTime() / 60_000), s.facts?.made, s.year, s.route?.shut, s.route?.warnings?.map((w) => w.b + w.kind), Object.keys(doors).length].join("|");
    if (k === key) return;
    key = k;
    let changed = false;
    const want = closedOn(s.route);
    for (const b of new Set([...tinted, ...want])) {
      changed = tint(b, want.has(b) ? TINT : null) || changed;
      if (want.has(b)) tinted.add(b);
      else tinted.delete(b);
    }
    if (mesh) {
      let n = 0;
      const m = new THREE.Matrix4();
      for (const [b, list] of Object.entries(doors))
        if (state(b) === "closed" && !gone(b)) for (const e of list) mesh.setMatrixAt(n++, shutterMatrix(e, st.baseY(b, e[0], e[1]), m));
      changed ||= mesh.count !== n || n > 0;
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    if (changed) (st.renderer.shadowMap.needsUpdate = true), st.redraw();
  }
  ui.subscribe(update);
  onYear(() => ((key = ""), update())); // while the years play, a building is finished within its year too
  setInterval(update, 60_000); // opening and closing times pass
  return {
    /** Once the exterior models are in: fetch the entrances (the terrain is in by then: shutters stand on it), then tint and
     *  draw. A missing file leaves the map with no shutters. */
    async load() {
      doors = await fetch("/shutters.json").then((r) => r.json()).catch(() => (console.warn("no shutters.json: run npm run models"), {}));
      const n = Object.values(doors).reduce((a, l) => a + l.length, 0);
      if (n) {
        const steel = new THREE.MeshStandardMaterial({ color: 0x8c939a, metalness: 0.6, roughness: 0.45 });
        const matte = new THREE.MeshLambertMaterial({ color: 0x727980 }); // Very low has no sky for steel to mirror: its shade there
        const dress = () => (bareMap(st.graphics()) ? matte : steel);
        mesh = new THREE.InstancedMesh(shutterGeometry(), dress(), n);
        st.onLevel(() => void (mesh!.material = dress()));
        mesh.name = "shutters";
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.count = 0;
        st.scene.add(mesh);
      }
      key = "";
      update();
    },
  };
}
