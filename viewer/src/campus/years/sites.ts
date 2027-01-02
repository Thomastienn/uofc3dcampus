// The construction sites while the past years play (play.ts): each building's earth and fence, its frame going up, its own walls
// following from the ground, and a crane beside it that leaves once it stands (site.ts makes the shapes). Nothing of it stays after.
import * as THREE from "three";
import { surface } from "../../life/hooks";
import { atOnce, paced, type Pace, type Steps } from "../../paced";
import type { Stage } from "../../stage";
import type { campusExteriors } from "../exterior";
import type { CampusScene } from "../scene";
import { WALLS } from "./past";
import { onSites, play } from "./play";
import { CELL, earth, frame, shape, type Solid } from "./site";

/** Shares of a building's time (0..1). dig: the earth is bare. frame, walls: from its first floor to its last. leave: the crane and the earth go. */
const PART = { dig: 0.16, frame: [0.12, 0.58], walls: [WALLS, 0.9], leave: 0.9 };
const SHADOW_MS = 100;
const share = (k: number, [a, b]: number[]) => Math.min(1, Math.max(0, (k - a) / (b - a)));

const built = surface(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
const paint = surface(new THREE.MeshLambertMaterial({ color: 0xe0a53a }));
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function mesh(s: Solid, shadow: boolean) {
  const g = new THREE.BufferGeometry().setIndex(s.index);
  g.setAttribute("position", new THREE.Float32BufferAttribute(s.pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(s.col, 3));
  const m = new THREE.Mesh(g, built);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

export function constructionSites(st: Stage, campus: CampusScene, { grow, triangles }: ReturnType<typeof campusExteriors>, named: () => void) {
  const group = Object.assign(new THREE.Group(), { name: "sites" });
  group.userData.outdoors = true;
  st.scene.add(group);
  const mast = box(1.8, 1, 1.8, 0, 0.5, 0), arm = [box(1, 1.2, 1.3, 0.5, 0, 0), box(1, 2.2, 2.2, -0.5, 0, 0)];
  /** One building's site, in steps short enough for a frame each; null for one with no model on the map. */
  function* site(code: string) {
    const b = campus.get(code), tris: number[] = [];
    triangles((_, ...t) => void tris.push(...t), code);
    yield;
    const s = b && shape(tris, b.base);
    if (!s) return null;
    yield;
    // the crane: past the south-east corner, so that with north up it stands before the building, not behind it
    const c = Math.cos(s.turn), n = Math.sin(s.turn), world = (x: number, z: number) => [c * x - n * z, n * x + c * z];
    const [cx, cz] = world(s.x + (s.w * CELL) / 2, s.z + (s.h * CELL) / 2);
    let at = [cx, cz], best = -Infinity;
    for (let i = 0; i < s.top.length; i++) if (s.top[i] > -Infinity) {
      const [x, z] = world(s.x + ((i % s.w) + 0.5) * CELL, s.z + (Math.floor(i / s.w) + 0.5) * CELL), d = x - cx + z - cz;
      if (d > best) (best = d), (at = [x + 4, z + 4]);
    }
    const reach = Math.min(42, Math.max(20, Math.hypot(at[0] - cx, at[1] - cz) * 0.9)), base = st.y(at[0], at[1]), tall = s.high - base + 9;
    const floors = frame(s);
    yield;
    const soil = earth(s, (x, z) => st.y(...(world(x, z) as [number, number])) + 0.45, [c * at[0] + n * at[1], c * at[1] - n * at[0]]);
    const all = new THREE.Group(), turned = new THREE.Group(), frameMesh = mesh(floors, true), soilMesh = mesh(soil, false), tower = new THREE.Mesh(mast, paint), jib = new THREE.Group();
    const [front, back] = arm.map((g) => new THREE.Mesh(g, paint));
    front.scale.x = reach;
    back.scale.x = reach / 3;
    jib.add(front, back);
    for (const m of [tower, front, back]) m.castShadow = true;
    tower.position.set(at[0], base, at[1]);
    jib.position.set(at[0], base, at[1]);
    turned.rotation.y = -s.turn;
    turned.add(soilMesh, frameMesh);
    all.add(turned, tower, jib);
    const toward = Math.atan2(-(cz - at[1]), cx - at[0]);
    return {
      all,
      /** `fat`: how much thicker the crane is than it would be, to be seen from afar. */
      set(k: number, fat: number) {
        const digs = soil.steps, out = 1 - share(k, [PART.leave, 1]), up = share(k, [0.04, 0.2]) * out;
        soilMesh.geometry.setDrawRange(0, digs[Math.round((digs.length - 1) * Math.min(share(k, [0, PART.dig]), out))]);
        const n = Math.round(floors.steps.length * share(k, PART.frame));
        frameMesh.geometry.setDrawRange(0, n ? floors.steps[n - 1] : 0);
        frameMesh.visible = n > 0 && k < PART.leave;
        tower.visible = jib.visible = up > 0;
        const height = Math.max(0.1, tall * (1 - (1 - up) ** 2));
        tower.scale.set(fat, height, fat);
        jib.scale.set(1, fat, fat);
        jib.position.y = base + height;
        jib.rotation.y = toward + 0.9 * Math.sin(k * 9);
        grow(code, k > PART.walls[0] ? s.low - 3 + (s.high - s.low + 3.5) * share(k, PART.walls) : null);
      },
      free: () => [frameMesh, soilMesh].forEach((m) => m.geometry.dispose()),
    };
  }
  type Site = ReturnType<typeof site> extends Steps<infer T> ? T : never;
  const sites = new Map<string, Site>(), shown = new Set<string>();
  let shadowed = 0, pace: Pace = {}, warm = false;
  const drop = (code: string) => {
    const s = sites.get(code);
    if (s) group.remove(s.all), s.free();
    sites.delete(code);
  };
  /** Every site of the playback, the next first, in the time its frames leave over. */
  function* ready(codes: string[]): Steps<void> {
    for (const code of codes) if (!sites.has(code)) {
      const s = yield* site(code);
      if (!sites.has(code)) sites.set(code, s);
      else s?.free();
      yield;
    }
  }
  onSites({
    plan({ works }) {
      pace = {};
      paced(ready(works.map((w) => w.code)), pace, "sites").catch(() => {}); // let go of: the playback ended first
      if (warm) return;
      // their shader is built beside the first frames, not in one of them
      warm = true;
      group.visible = false;
      const seen = () => void (group.visible = true);
      const one = new THREE.Mesh(mast.clone().setAttribute("color", mast.getAttribute("normal")), built);
      void st.renderer.compileAsync(new THREE.Group().add(one, new THREE.Mesh(mast, paint)), st.camera, st.scene).then(seen, seen);
    },
    show(works) {
      if (!works.size && !shown.size) return;
      const now = performance.now(), fat = Math.min(2.5, Math.max(1, st.camera.position.distanceTo(st.controls.target) / 450));
      for (const code of [...shown]) if (!works.has(code)) {
        grow(code, null);
        shown.delete(code), drop(code);
        shadowed = 0;
      }
      for (const [code, k] of works) {
        if (!sites.has(code)) sites.set(code, atOnce(site(code)));
        const s = sites.get(code);
        if (!shown.has(code)) shown.add(code), s && group.add(s.all);
        s?.set(k, fat);
      }
      if (now - shadowed > SHADOW_MS) (shadowed = now), (st.renderer.shadowMap.needsUpdate = true), st.invalidateAO();
      st.redraw();
    },
  });
  let fresh = play.get().fresh;
  play.subscribe(() => {
    if (play.get().status !== "playing") (pace.gone = true), [...sites.keys()].forEach(drop); // nothing is kept of a playback that ended
    if (play.get().fresh !== fresh) (fresh = play.get().fresh), named();
  });
}
