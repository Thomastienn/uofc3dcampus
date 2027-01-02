// The trees near the eye, grown branch by branch (grow.ts): two batches, wood and leaves, one copy
// each per tree of the map. A copy draws as much of itself as its distance needs, and past BAND it is a far crown (instancing/tierBatch.ts).
import * as THREE from "three";
import type { Copy } from "../instancing/tierBatch.ts";
import { cullOnChange } from "../../../unchanged.ts";
import { BAND, grownU, SMALL } from "./band.ts";
import { cutAt, shareAt } from "./glsl.ts";
import type { Grown } from "./grow.ts";

/** m the eye moves before the copies pick again how much of them is drawn, and the distances (m) those amounts are for; the wood's are over
 *  the copy's size. */
const STEP = 3, STEPS = [18, 23, 28, 36, 46, 60, 80, BAND[0] - STEP, BAND[1] + STEP], WOOD = [18, 22, 28, 36, 46, 60, 80, 110, 150, 210, Infinity];

/** BatchedMesh's list of what it holds: a part of a geometry is one more entry over the same vertices (recheck on a three upgrade). */
interface Internals { _geometryInfo: { count: number; start: number; boundingSphere: THREE.Sphere | null }[]; _geometryCount: number }
/** Entries of b for the first counts[i] indices of geometry id. */
function parts(b: THREE.BatchedMesh, id: number, counts: number[], reach: number) {
  const t = b as unknown as Internals;
  b.getBoundingSphereAt(id, new THREE.Sphere());
  t._geometryInfo[id].boundingSphere!.radius += reach;
  return counts.map((count) => (t._geometryInfo.push({ ...t._geometryInfo[id], count }), t._geometryCount++));
}

/** far: the far crowns, whose copies are the same list; hides those that a grown tree stands for. */
export function nearTrees(kinds: Grown[], copies: Copy[], mats: { wood: THREE.Material; leaves: THREE.Material; woodShadow: THREE.Material; leafShadow: THREE.Material }, far: THREE.BatchedMesh) {
  const batch = (geos: THREE.BufferGeometry[], mat: THREE.Material, shadow: THREE.Material) => {
    const b = new THREE.BatchedMesh(copies.length, geos.reduce((s, g) => s + g.attributes.position.count, 0), geos.reduce((s, g) => s + g.index!.count, 0), mat);
    b.castShadow = b.receiveShadow = true;
    b.customDepthMaterial = shadow;
    b.userData.cutout = true; // post.ts: the contact shading would grey what shows between the twigs
    return b;
  };
  const w = batch(kinds.map((k) => k.wood), mats.wood, mats.woodShadow), l = batch(kinds.flatMap((k) => k.leaves ?? []), mats.leaves, mats.leafShadow);
  // all of them first: parts() adds to the end of the batch's list
  const whole = kinds.map((k) => ({ wood: w.addGeometry(k.wood), leaves: k.leaves ? l.addGeometry(k.leaves) : -1 }));
  const ids = kinds.map((k, j) => {
    const under = (cut: number) => {
      let n = k.sizes.length;
      if (cut) for (n = 0; n < k.sizes.length && k.sizes[n] > cut; ) n++;
      return 3 * n;
    };
    const near = (steps: number[]) => steps.map((_, i) => (i ? steps[i - 1] : 0));
    const cards = (k.leaves?.index!.count ?? 0) / 6;
    return { wood: parts(w, whole[j].wood, near(WOOD).map((d) => under(cutAt(d * 0.85))), 0.5), leaves: k.leaves && parts(l, whole[j].leaves, near(STEPS).map((d) => 6 * Math.ceil(cards * shareAt(d - STEP))), 1.5) };
  });
  const n = copies.length, o = new THREE.Object3D(), on = new Uint8Array(n), at = new Int8Array(n).fill(-1), thin = new Int8Array(n).fill(-1);
  copies.forEach((c, i) => {
    o.position.set(c.x, c.y, c.z);
    o.rotation.y = c.turn;
    o.scale.set(c.size * (c.wide ?? 1), c.size, c.size * (c.wide ?? 1));
    o.updateMatrix();
    for (const [b, id] of [[w, ids[c.kind].wood[0]], [l, ids[c.kind].leaves?.[0] ?? 0]] as const) b.addInstance(id), b.setMatrixAt(i, o.matrix), b.setVisibleAt(i, false);
  });
  w.computeBoundingSphere(), l.computeBoundingSphere();
  cullOnChange(w), cullOnChange(l);
  const last = new THREE.Vector3(Infinity, 0, 0), { value: eye } = grownU.grownEye;
  /** Before each frame: what stands how near the camera. */
  const look = (camera: THREE.Camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (eye.distanceToSquared(last) < STEP * STEP) return;
    last.copy(eye);
    for (let i = 0; i < n; i++) {
      const { x, y, z, kind, size } = copies[i], d = Math.hypot(x - eye.x, y + 2 - eye.y, z - eye.z), counts = d / Math.min(1, size / SMALL), step = STEPS.findIndex((e) => counts <= e), was = at[i];
      const { wood: a, leaves: b } = ids[kind], fine = step < 0 ? -1 : WOOD.findIndex((e) => d <= e * size);
      if (fine >= 0 && fine !== thin[i]) w.setGeometryIdAt(i, a[(thin[i] = fine)]);
      if (step === was) continue;
      at[i] = step;
      if (step >= 0 && b) l.setGeometryIdAt(i, b[step]);
      if (step >= 0 !== !!on[i]) (on[i] = +(step >= 0)), w.setVisibleAt(i, !!on[i]), b && l.setVisibleAt(i, !!on[i]);
      far.setVisibleAt(i, step < 0 || step === STEPS.length - 1); // nearer, the grown tree is whole
    }
  };
  return { wood: w, leaves: l, look };
}
