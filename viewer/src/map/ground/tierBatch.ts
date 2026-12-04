import * as THREE from "three";
import { cullOnChange } from "../../unchanged.ts";
import type { Level } from "../../quality";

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

/** A copy: which kind, its base position, rotation.y, scale and instance colour (none: white, the model's own). */
export interface Copy { kind: number; x: number; y: number; z: number; turn: number; size: number; color?: THREE.Color }

/** m the camera moves before the copies re-pick their tiers. */
const STEP = 5;

/** Every copy (the trees, or the parked cars) in one BatchedMesh: one draw call, culled per copy, each at the tier its camera
 *  distance picks. geos[k][t]: kind k at tier steps[t] (models share one texture atlas, so one material draws them all). */
export function tierBatch(geos: THREE.BufferGeometry[][], mat: THREE.Material, trees: Copy[], steps: Level[]) {
  const all = geos.flat();
  const b = new THREE.BatchedMesh(trees.length, all.reduce((s, g) => s + g.attributes.position.count, 0),
    all.reduce((s, g) => s + (g.index?.count ?? 0), 0), mat);
  const ids = geos.map((ts) => ts.map((g) => b.addGeometry(g)));
  const o = new THREE.Object3D();
  const tier = new Uint8Array(trees.length);
  for (const t of trees) {
    o.position.set(t.x, t.y, t.z);
    o.rotation.y = t.turn;
    o.scale.setScalar(t.size);
    o.updateMatrix();
    const i = b.addInstance(ids[t.kind][0]);
    b.setMatrixAt(i, o.matrix);
    if (t.color) b.setColorAt(i, t.color);
  }
  b.computeBoundingSphere();
  b.castShadow = true;
  const last = new THREE.Vector3(Infinity, 0, 0), eye = new THREE.Vector3(), inv = new THREE.Matrix4();
  cullOnChange(b);
  const draw = b.onBeforeRender.bind(b);
  b.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv.copy(b.matrixWorld).invert()); // in the copies' frame
    if (eye.distanceTo(last) > STEP) {
      last.copy(eye);
      for (let i = 0; i < trees.length; i++) {
        // sqrt of the sum, not Math.hypot: several times faster, and this runs for every copy
        const t = trees[i], dx = t.x - last.x, dy = t.y - last.y, dz = t.z - last.z, k = tierAt(Math.sqrt(dx * dx + dy * dy + dz * dz), steps);
        if (k !== tier[i]) b.setGeometryIdAt(i, ids[t.kind][(tier[i] = k)]);
      }
    }
    draw(renderer, scene, camera, geometry, material, group);
  };
  return b;
}
