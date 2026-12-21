// Where the buildings stand and where the westerly drifts the fallen leaves round them, for the litter (litter.ts) and the piles
// (leafmap.ts): the exterior models' plan from above, then each cell's drift: deepest against a wall in its lee, thinning out
// over LEE, a band piled on the windward face and a little along every wall.
import * as THREE from "three";
import { blur, type Shelter, WIND } from "./leafmap.ts";

/** m a cell. */
const CELL = 2;
/** m of lee a wall gives: leaves settle thickest against it, none past this. */
const LEE = 15;
/** m out from a windward face the wind piles them against it. */
const FACE = 2.5;

type Plan = Omit<Shelter, "drift">;

/** Mark the plan's cells under one triangle (x, z of its three corners, m): inside it and along its edges, as a wall stands
 *  edge-on from above. */
export function fill(g: Plan, t: ArrayLike<number>) {
  const { x0, z0, cell, w, h, data } = g;
  // plain numbers, no arrays or closures: the exteriors have over half a million triangles
  const ua = (t[0] - x0) / cell, va = (t[1] - z0) / cell, ub = (t[2] - x0) / cell, vb = (t[3] - z0) / cell, uc = (t[4] - x0) / cell, vc = (t[5] - z0) / cell;
  edge(g, ua, va, ub, vb), edge(g, ub, vb, uc, vc), edge(g, uc, vc, ua, va);
  const i0 = Math.max(0, Math.floor(Math.min(ua, ub, uc))), i1 = Math.min(w - 1, Math.max(ua, ub, uc)), j1 = Math.min(h - 1, Math.max(va, vb, vc));
  for (let j = Math.max(0, Math.floor(Math.min(va, vb, vc))); j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const x = i + 0.5, y = j + 0.5;
      const a = (ub - ua) * (y - va) - (vb - va) * (x - ua), b = (uc - ub) * (y - vb) - (vc - vb) * (x - ub), c = (ua - uc) * (y - vc) - (va - vc) * (x - uc);
      if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) data[j * w + i] = 1;
    }
}
/** Mark the plan's cells under the line from (u, v) to (p, q), in cells. */
function edge({ w, h, data }: Plan, u: number, v: number, p: number, q: number) {
  const n = Math.ceil(2 * Math.hypot(p - u, q - v)) + 1;
  for (let k = 0; k <= n; k++) {
    const i = Math.floor(u + ((p - u) * k) / n), j = Math.floor(v + ((q - v) * k) / n);
    if (i >= 0 && j >= 0 && i < w && j < h) data[j * w + i] = 1;
  }
}

/** Each cell's drift 0..255 round the plan's buildings; none inside them. */
export function drifts(g: Plan) {
  const { w, h, cell, data } = g, f = new Float32Array(w * h);
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && data[j * w + i] > 0;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (data[j * w + i]) {
        f[j * w + i] = 1; // so the blur keeps the drift deep against the wall
        continue;
      }
      let v = 0;
      for (let k = 1; k * cell <= LEE + cell && !v; k++)
        if (at(Math.round(i - WIND[0] * k), Math.round(j - WIND[1] * k))) v = Math.max(0, 1 - ((k - 0.5) * cell) / LEE) ** 1.5;
      for (let k = 1; k * cell <= FACE + cell; k++) if (at(Math.round(i + WIND[0] * k), Math.round(j + WIND[1] * k))) v = Math.max(v, 0.6);
      if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) v = Math.max(v, 0.35);
      f[j * w + i] = v;
    }
  blur(f, w, h, 2); // 2 cells: 1 leaves the march's staircase
  const out = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) out[k] = data[k] ? 0 : Math.round(255 * Math.min(1, f[k]));
  return out;
}

/** The plan and drifts of these models (the exteriors), within reach m of the origin. shortcut: the buildings alone, not the
 *  fences, hedges or kerbs; draw those in if leaves should bank against them too. */
export function shelter(roots: THREE.Object3D[], reach: number): Shelter | undefined {
  const box = new THREE.Box3();
  // a model added since the last frame: expandByObject's own update would clear its flag but not its children's, leaving them at the origin
  for (const r of roots) {
    r.updateMatrixWorld();
    const b = r as THREE.BatchedMesh;
    if (b.isBatchedMesh) {
      if (!b.boundingBox) b.computeBoundingBox();
      if (b.boundingBox) box.union(b.boundingBox);
    } else box.expandByObject(r);
  }
  if (box.isEmpty()) return undefined;
  const x0 = Math.max(-reach, box.min.x - LEE), z0 = Math.max(-reach, box.min.z - LEE);
  const w = Math.ceil((Math.min(reach, box.max.x + LEE) - x0) / CELL), h = Math.ceil((Math.min(reach, box.max.z + LEE) - z0) / CELL);
  const g: Plan = { x0, z0, cell: CELL, w, h, data: new Uint8Array(w * h) }, p = new THREE.Vector3(), t = new Float32Array(6), bm = new THREE.Matrix4();
  for (const r of roots)
    r.traverse((o) => {
      const b = o as THREE.BatchedMesh;
      if (b.isBatchedMesh) {
        const pos = b.geometry.getAttribute("position"), idx = b.geometry.index;
        if (!pos?.array) return;
        for (let i = 0; i < b.instanceCount; i++) {
          const rge = b.getGeometryRangeAt(b.getGeometryIdAt(i));
          if (!rge) continue;
          b.getMatrixAt(i, bm).premultiply(b.matrixWorld);
          const v0 = rge.vertexStart, vc = rge.vertexCount, xz = new Float32Array(vc * 2);
          for (let v = 0; v < vc; v++) p.fromBufferAttribute(pos, v0 + v).applyMatrix4(bm), (xz[2 * v] = p.x), (xz[2 * v + 1] = p.z);
          if (idx && rge.indexCount >= 0) {
            for (let k = 0; k + 2 < rge.indexCount; k += 3) {
              for (let c = 0; c < 3; c++) {
                const v = idx.getX(rge.indexStart + k + c) - v0;
                (t[2 * c] = xz[2 * v]), (t[2 * c + 1] = xz[2 * v + 1]);
              }
              fill(g, t);
            }
          } else {
            for (let k = 0; k + 2 < vc; k += 3) {
              for (let c = 0; c < 3; c++) (t[2 * c] = xz[2 * (k + c)]), (t[2 * c + 1] = xz[2 * (k + c) + 1]);
              fill(g, t);
            }
          }
        }
        return;
      }
      const m = o as THREE.Mesh, pos = m.isMesh ? m.geometry.getAttribute("position") : undefined;
      if (!pos?.array) return; // released after upload
      const idx = m.geometry.index, n = idx ? idx.count : pos.count, xz = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld), (xz[2 * i] = p.x), (xz[2 * i + 1] = p.z);
      for (let k = 0; k + 2 < n; k += 3) {
        for (let c = 0; c < 3; c++) {
          const v = idx ? idx.getX(k + c) : k + c;
          (t[2 * c] = xz[2 * v]), (t[2 * c + 1] = xz[2 * v + 1]);
        }
        fill(g, t);
      }
    });
  return { ...g, drift: drifts(g) };
}
