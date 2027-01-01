import * as THREE from "three";
import { cullOnChange } from "../../../unchanged.ts";
import type { Level } from "../../../quality";

/** m from the camera out to which a tree or parked car draws at a tier: full models up close, _md to the middle distance, _lo beyond. */
export const TIER_UNTIL: Record<Level, number> = { high: 150, medium: 600, low: Infinity, verylow: Infinity };
const ORDER: Level[] = ["high", "medium", "low"];
/** The tiers a copy steps down through with distance at quality level l: l's own, then each lower one (very low draws low's). */
export const ladder = (l: Level) => ORDER.slice(ORDER.indexOf(l === "verylow" ? "low" : l));
/** Index into steps (a ladder) for a copy d m from the camera. */
export function tierAt(d: number, steps: Level[]) {
  let i = 0;
  while (i < steps.length - 1 && d > TIER_UNTIL[steps[i]]) i++;
  return i;
}

/** A copy: which kind, its base position, rotation.y, scale, how much wider still (none: 1), how many times as far off as it is it counts for its tier (none: 1), m from the camera out to which it draws at all (none: any, or GONE for one with `off`) and instance colour (none: white, the model's own). */
export interface Copy { kind: number; x: number; y: number; z: number; turn: number; size: number; wide?: number; off?: number; until?: number; color?: THREE.Color }

/** m from the camera past which a copy that counts as farther than it is (a shrub) is under two pixels, and not drawn. */
const GONE = 450;
/** m the camera moves before the copies re-pick their tiers. */
const STEP = 5;

/** Every copy (the trees, or the parked cars) in one BatchedMesh: one draw call, culled per copy, each at the tier its camera
 *  distance picks. geos[k][t]: kind k at tier steps[t], fewer for a kind that is gone before the later ones (models share one texture atlas, so one material draws them all). */
export function tierBatch(geos: THREE.BufferGeometry[][], mat: THREE.Material, trees: Copy[], steps: Level[], until: Record<Level, number> = TIER_UNTIL) {
  const all = geos.flat();
  const b = new THREE.BatchedMesh(trees.length, all.reduce((s, g) => s + g.attributes.position.count, 0),
    all.reduce((s, g) => s + (g.index?.count ?? 0), 0), mat);
  b.sortObjects = false; // opaque batch: skipping per-frame JS radix sort over thousands of copies cuts orbit CPU sharply
  const ids = geos.map((ts) => ts.map((g) => b.addGeometry(g)));
  const o = new THREE.Object3D();
  const n = trees.length;
  const tier = new Uint8Array(n), gone = new Uint8Array(n);
  // flat typed arrays instead of retaining n JS Copy objects: lower heap and faster cache-linear distance loop
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n), pk = new Uint16Array(n), off = new Float32Array(n), far = new Float32Array(n), end = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const t = trees[i];
    (px[i] = t.x), (py[i] = t.y), (pz[i] = t.z), (pk[i] = t.kind), (off[i] = (t.off ?? 1) ** 2), (far[i] = (t.until ?? (t.off ? GONE : Infinity)) ** 2 * off[i]), (end[i] = ids[t.kind].length - 1);
    o.position.set(t.x, t.y, t.z);
    o.rotation.y = t.turn;
    o.scale.set(t.size * (t.wide ?? 1), t.size, t.size * (t.wide ?? 1));
    o.updateMatrix();
    const id = b.addInstance(ids[t.kind][0]);
    b.setMatrixAt(id, o.matrix);
    if (t.color) b.setColorAt(id, t.color);
  }
  b.computeBoundingSphere();
  b.castShadow = true;
  // free normal/uv/color CPU arrays once uploaded to VRAM (lifeNeedle stays for fall broadleaf detection)
  const release = function (this: THREE.BufferAttribute) { this.array = new (this.array.constructor as new (k: number) => THREE.TypedArray)(0); };
  for (const [k, a] of Object.entries(b.geometry.attributes)) if (k !== "position" && k !== "lifeNeedle" && a instanceof THREE.BufferAttribute) a.onUpload(release);
  const sq = steps.map((l) => until[l] * until[l]);
  const last = new THREE.Vector3(Infinity, 0, 0), eye = new THREE.Vector3(), inv = new THREE.Matrix4();
  cullOnChange(b);
  const draw = b.onBeforeRender.bind(b);
  b.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv.copy(b.matrixWorld).invert()); // in the copies' frame
    if (eye.distanceToSquared(last) > STEP * STEP) {
      last.copy(eye);
      const lx = last.x, ly = last.y, lz = last.z;
      for (let i = 0; i < n; i++) {
        const dx = px[i] - lx, dy = py[i] - ly, dz = pz[i] - lz, d2 = (dx * dx + dy * dy + dz * dz) * off[i];
        let k = 0;
        while (k < end[i] && d2 > sq[k]) k++;
        if (+(d2 > far[i]) !== gone[i]) b.setVisibleAt(i, !(gone[i] ^= 1));
        if (k !== tier[i]) b.setGeometryIdAt(i, ids[pk[i]][(tier[i] = k)]);
      }
    }
    draw(renderer, scene, camera, geometry, material, group);
  };
  return b;
}
