import * as THREE from "three";
import type { Level } from "../../quality";

/** m from the camera out to which a tree draws at a tier: full models up close, _md to the middle distance, _lo beyond. */
export const TIER_UNTIL: Record<Level, number> = { high: 150, medium: 600, low: Infinity };
const ORDER: Level[] = ["high", "medium", "low"];
/** The tiers a tree steps down through with distance at quality level l: l's own, then each lower one. */
export const ladder = (l: Level) => ORDER.slice(ORDER.indexOf(l));
/** Index into steps (a ladder) for a tree d m from the camera. */
export function tierAt(d: number, steps: Level[]) {
  let i = 0;
  while (i < steps.length - 1 && d > TIER_UNTIL[steps[i]]) i++;
  return i;
}

/** A tree: which kind, its base position, rotation.y and scale. */
export interface Tree { kind: number; x: number; y: number; z: number; turn: number; size: number }

/** m the camera moves before the trees re-pick their tiers. */
const STEP = 5;

/** Every tree in one BatchedMesh: one draw call, culled per tree, each at the tier its camera distance picks.
 *  geos[k][t]: kind k at tier steps[t] (models share one texture atlas, so one material draws them all). */
export function treeBatch(geos: THREE.BufferGeometry[][], mat: THREE.Material, trees: Tree[], steps: Level[]) {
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
    b.setMatrixAt(b.addInstance(ids[t.kind][0]), o.matrix);
  }
  b.computeBoundingSphere();
  b.castShadow = true;
  const last = new THREE.Vector3(Infinity, 0, 0), eye = new THREE.Vector3(), inv = new THREE.Matrix4();
  const draw = b.onBeforeRender.bind(b);
  b.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv.copy(b.matrixWorld).invert()); // in the trees' frame
    if (eye.distanceTo(last) > STEP) {
      last.copy(eye);
      trees.forEach((t, i) => {
        const k = tierAt(Math.hypot(t.x - last.x, t.y - last.y, t.z - last.z), steps);
        if (k !== tier[i]) b.setGeometryIdAt(i, ids[t.kind][(tier[i] = k)]);
      });
    }
    draw(renderer, scene, camera, geometry, material, group);
  };
  return b;
}
