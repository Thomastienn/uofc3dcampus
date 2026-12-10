// Foundations: where the real ground drops beside a building, its walls stop at the ground floor and it looks afloat.
// Extend each wall foot down past the ground as a plain concrete band, set just behind the wall.
import * as THREE from "three";

const BAND = 0.1; // m above max(lowest vertex, ground floor): a wall foot (bake/auditGround.ts bottomEdges)
const INSET = 0.1; // m behind the wall: no z-fight with a model's own skirt
const LIP = 0.3; // m up behind the wall, so the gap under the wall foot shows concrete
const DEPTH = 0.3; // m below the lowest ground along the edge
const GAP = 0.05; // m of air under a wall foot before it gets a foundation
const STEP = 2; // m between ground samples along an edge

/** Foundation triangles (world xyz, 9 per triangle) under the wall feet of `tris` (world, 9 per triangle).
 *  `floor`: world y of the ground floor; `ground(x, z)`: terrain height. */
export function foundationTris(tris: ArrayLike<number>, floor: number, ground: (x: number, z: number) => number) {
  let min = Infinity;
  for (let i = 1; i < tris.length; i += 3) min = Math.min(min, tris[i]);
  const top = Math.max(min, floor) + BAND, seen = new Set<string>(), out: number[] = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < tris.length; t += 9) {
    const p = (k: number) => [tris[t + 3 * k], tris[t + 3 * k + 1], tris[t + 3 * k + 2]];
    e1.set(tris[t + 3] - tris[t], tris[t + 4] - tris[t + 1], tris[t + 5] - tris[t + 2]);
    e2.set(tris[t + 6] - tris[t], tris[t + 7] - tris[t + 1], tris[t + 8] - tris[t + 2]);
    n.crossVectors(e1, e2).normalize();
    const h = Math.hypot(n.x, n.z);
    if (h < 0.7) continue; // floors, roofs, sloped faces: only walls have feet
    const nx = n.x / h, nz = n.z / h;
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
      const a = p(i), b = p(j);
      if (a[1] > top || b[1] > top) continue;
      const key = [a, b].map((v) => v.map((c) => c.toFixed(2)).join()).sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]), k = Math.max(1, Math.ceil(len / STEP));
      let low = Infinity, air = false;
      for (let s = 0; s <= k; s++) {
        const f = s / k, g = ground(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f);
        low = Math.min(low, g);
        air ||= a[1] + (b[1] - a[1]) * f - g > GAP;
      }
      if (!air) continue;
      const bot = low - DEPTH;
      const [ax, az, bx, bz] = [a[0] - nx * INSET, a[2] - nz * INSET, b[0] - nx * INSET, b[2] - nz * INSET];
      const q = [[ax, a[1] + LIP, az], [bx, b[1] + LIP, bz], [bx, bot, bz], [ax, bot, az]];
      // (q1 - q0) x (q2 - q0) is along (dz, 0, -dx): keep that winding if it faces out (+n), else flip
      const outward = (bz - az) * nx - (bx - ax) * nz > 0;
      const quad = outward ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[3], q[2], q[0], q[2], q[1]];
      for (const v of quad) out.push(...v);
    }
  }
  return out;
}

const concrete = new THREE.MeshStandardMaterial({ color: 0x8c8a85, roughness: 0.95 });

/** A foundation mesh for model `o` (placed, local origin at the ground floor), as a child of `o`; null if none needed. */
export function addFoundation(o: THREE.Object3D, ground: (x: number, z: number) => number) {
  o.updateMatrixWorld(true);
  const top = Math.max(new THREE.Box3().setFromObject(o).min.y, o.position.y) + BAND;
  const tris: number[] = [], t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position, idx = m.geometry.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) t[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
      if (t.some((p) => p.y <= top)) for (const p of t) tris.push(p.x, p.y, p.z); // only triangles that reach the wall feet
    }
  });
  const f = foundationTris(tris, o.position.y, ground);
  if (!f.length) return null;
  for (let i = 0; i < f.length; i += 3) (f[i] -= o.position.x), (f[i + 1] -= o.position.y), (f[i + 2] -= o.position.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(f, 3));
  g.setIndex([...Array(f.length / 3).keys()]); // indexed like the glTF meshes it may batch with
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, concrete);
  mesh.name = "foundation";
  o.add(mesh);
  return mesh;
}
