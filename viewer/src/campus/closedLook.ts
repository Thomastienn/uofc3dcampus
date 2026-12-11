// How open and closed buildings look on the map, at routeClock() (ui/store.ts): a closed tint on the buildings a route goes
// round or can't get into, the "Open now" layer's open or closed tint on every building with known hours, and a steel
// shutter down over each entrance of a closed building (none when its hours are not known).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Stage } from "../stage";
import { stateAt, type OpenState } from "./facts/closed.ts";
import { hoursOf, routeClock, ui, type UIState } from "../ui/store.ts";

export type Look = "open" | "closed";
/** Tints multiplied into a building's colours. Closed is darker as well as red, so it reads without telling red from green. */
export const TINT: Record<Look, THREE.Color> = { open: new THREE.Color(0.62, 1, 0.74), closed: new THREE.Color(0.85, 0.3, 0.28) };

/** Each building's look: with the layer on, every building open or closed by `state` (unknown: none); always, the ones the
 *  route goes round (`shut`) or gets to when closed (its "closed" warnings, the destination's too). */
export function looks(codes: Iterable<string>, state: (b: string) => OpenState["state"], route: UIState["route"], layer: boolean) {
  const out = new Map<string, Look>();
  if (layer)
    for (const b of codes) {
      const s = state(b);
      if (s !== "unknown") out.set(b, s);
    }
  for (const b of [...(route?.shut ?? []), ...(route?.warnings ?? []).filter((w) => w.kind === "closed").map((w) => w.b)]) out.set(b, "closed");
  return out;
}

/** An entrance from entrances.json (viewer/bake/bake.ts): world x, z, rot (+z out of the building), width, its floor's y. */
export type Entrance = [x: number, z: number, rot: number, w: number, y: number];
const OUT = 0.15; // m in front of the door: the shutter hangs outside it
/** A shutter's matrix: at the door, turned with it, as wide; `base`: the building's ground y. */
export function shutterMatrix([x, z, rot, w, y]: Entrance, base: number, m = new THREE.Matrix4()) {
  return m.compose(new THREE.Vector3(x + Math.sin(rot) * OUT, base + y, z + Math.cos(rot) * OUT),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(w, 1, 1));
}

const REACH = 6; // m: how far from the plan's door the model's wall may stand
/** The entrance moved onto the exterior model's wall, where the shutter shows: the plans' door point is often a few metres
 *  inside the model, and its facing sometimes inward. From REACH out on each side, the wall met nearest the door wins, and the
 *  shutter faces the side it was met from. `hit`: distance from `from` along `dir` to the first wall, null for none. */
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
    const k = [Math.floor(at.getTime() / 60_000), s.layers.hours, !!s.facts, s.route?.shut, s.route?.warnings?.map((w) => w.b + w.kind), Object.keys(doors).length].join("|");
    if (k === key) return;
    key = k;
    let changed = false;
    const want = looks(Object.keys(s.facts?.buildings ?? {}), state, s.route, s.layers.hours);
    for (const b of new Set([...tinted, ...want.keys()])) {
      const l = want.get(b);
      changed = tint(b, l ? TINT[l] : null) || changed;
      if (l) tinted.add(b);
      else tinted.delete(b);
    }
    if (mesh) {
      let n = 0;
      const m = new THREE.Matrix4();
      for (const [b, list] of Object.entries(doors))
        if (state(b) === "closed") for (const e of list) mesh.setMatrixAt(n++, shutterMatrix(e, st.baseY(b, e[0], e[1]), m));
      changed ||= mesh.count !== n || n > 0;
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    if (changed) (st.renderer.shadowMap.needsUpdate = true), st.redraw();
  }
  ui.subscribe(update);
  setInterval(update, 60_000); // opening and closing times pass
  return {
    /** Once the exterior models are in: fetch the entrances (the terrain is in by then: shutters stand on it), then tint and
     *  draw. A missing file leaves the map with no shutters. */
    async load() {
      const plan: Record<string, Entrance[]> = await fetch("/entrances.json").then((r) => r.json()).catch(() => (console.warn("no entrances.json: run bake"), {}));
      const walls = st.scene.children.filter((o) => o.name === "exterior"), ray = new THREE.Raycaster();
      ray.far = REACH + 1;
      const hit = (from: THREE.Vector3, dir: THREE.Vector3) => (ray.set(from, dir), ray.intersectObjects(walls, false)[0]?.distance ?? null);
      doors = Object.fromEntries(Object.entries(plan).map(([b, list]) => [b, list.map((e) => onWall(e, st.baseY(b, e[0], e[1]) + e[4] + 1.2, hit))]));
      const n = Object.values(doors).reduce((a, l) => a + l.length, 0);
      if (n) {
        mesh = new THREE.InstancedMesh(shutterGeometry(), new THREE.MeshStandardMaterial({ color: 0x8c939a, metalness: 0.6, roughness: 0.45 }), n);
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
