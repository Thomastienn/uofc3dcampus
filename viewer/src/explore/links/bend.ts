// A floor that slopes to the next building (Way.grade): what is drawn of it flat, moved to the heights it is walked at.
import * as THREE from "three";
import { inside } from "../../geometry.ts";
import { CEILING } from "../indoor/surfaces/slabs.ts";
import { fall, type Way } from "./classify.ts";
import { rise } from "./passage.ts";

type Line = [nx: number, nz: number, c: number]; // nx * x + nz * z = c
const BESIDE = 0.45; // m past the ring where a wall is still the one at its side: it stands on both floors, so it is stretched, not moved

/** Where a triangle must be cut for the slope to fit it: along the ring, and where the slope starts and ends. */
function cuts({ from: [ax, az], to: [bx, bz], ring }: NonNullable<Way["grade"]>): Line[] {
  const l2 = (bx - ax) ** 2 + (bz - az) ** 2, nx = (bx - ax) / l2, nz = (bz - az) / l2, c = nx * ax + nz * az;
  return [[nx, nz, c], [nx, nz, c + 1], ...ring.map(([x, z], i): Line => {
    const [u, v] = ring[(i + 1) % ring.length], l = Math.hypot(u - x, v - z), n = [(v - z) / l, (x - u) / l];
    return [n[0], n[1], n[0] * x + n[1] * z];
  })];
}

/** Both sides of a polygon along a line: its corners are number lists that start with x, y, z. */
function split(poly: number[][], [nx, nz, c]: Line) {
  const d = poly.map((p) => nx * p[0] + nz * p[2] - c);
  if (d.every((v) => v > -1e-5) || d.every((v) => v < 1e-5)) return [poly];
  return [1, -1].map((side) => poly.flatMap((p, i) => {
    const j = (i + 1) % poly.length, a = side * d[i], b = side * d[j], k = a / (a - b);
    return [...a >= 0 ? [p] : [], ...a > 0 && b < 0 || a < 0 && b > 0 ? [p.map((v, n) => v + k * (poly[j][n] - v))] : []];
  })).filter((p) => p.length > 2);
}

function near([x, z]: [number, number], ring: [number, number][]) {
  return ring.some(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - k * dx, z - az - k * dz) < BESIDE;
  });
}

/** `g`, drawn at `to` in the floor's frame, along the slope of `w`: a copy, or null where the slope does not reach it. */
export function bent(g: THREE.BufferGeometry, w: Way, to = new THREE.Matrix4()) {
  const grade = w.grade!, xs = grade.ring.map((p) => p[0]), zs = grade.ring.map((p) => p[1]), lines = cuts(grade), names = Object.keys(g.attributes).filter((n) => n !== "position");
  const pos = g.attributes.position, back = to.clone().invert(), v = new THREE.Vector3(), out: number[][] = [];
  let moved = false;
  for (let i = 0, n = g.index?.count ?? pos.count; i < n; i += 3) {
    const tri = [0, 1, 2].map((k) => {
      const at = g.index ? g.index.getX(i + k) : i + k;
      v.fromBufferAttribute(pos, at).applyMatrix4(to);
      return [v.x, v.y, v.z, ...names.flatMap((name) => { const a = g.attributes[name]; return Array.from({ length: a.itemSize }, (_, c) => a.getComponent(at, c)); })];
    });
    const off = (k: number, low: number, high: number) => tri.every((p) => p[k] < low) || tri.every((p) => p[k] > high);
    if (off(0, Math.min(...xs) - BESIDE, Math.max(...xs) + BESIDE) || off(2, Math.min(...zs) - BESIDE, Math.max(...zs) + BESIDE)) { out.push(...tri); continue; }
    const [a, b, c] = tri, up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), flat = Math.abs(up) > 1e-4; // m2 seen from above: a wall has none
    for (const poly of lines.reduce((all, line) => all.flatMap((p) => split(p, line)), [tri])) {
      const mid: [number, number] = [0, 2].map((k) => poly.reduce((s, p) => s + p[k], 0) / poly.length) as [number, number];
      const within = inside(mid, grade.ring), side = !within && !flat && near(mid, grade.ring);
      const at = !within && !side ? poly : poly.map(([x, y, z, ...more]) => {
        const h = fall(w, x, z), share = Math.max(0, Math.min(1, y / CEILING));
        moved ||= h !== 0;
        return [x, y + (within ? h : h * (h > 0 ? share : 1 - share)), z, ...more];
      });
      for (let k = 2; k < at.length; k++) out.push(at[0], at[k - 1], at[k]);
    }
  }
  if (!moved) return null;
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(out.flatMap(([x, y, z]) => v.set(x, y, z).applyMatrix4(back).toArray()), 3));
  let from = 3;
  for (const name of names) {
    const { itemSize } = g.attributes[name], at = from;
    made.setAttribute(name, new THREE.Float32BufferAttribute(out.flatMap((p) => p.slice(at, at + itemSize)), itemSize));
    from += itemSize;
  }
  return made;
}

/** Move all that is drawn under `parts` (children of a floor's group) to where its slopes put it. Returns what frees the copies. */
export function bend(parts: THREE.Object3D[], ways: Way[]) {
  const made: THREE.BufferGeometry[] = [], m = new THREE.Matrix4();
  for (const w of ways) if (w.grade?.on === "here") for (const root of parts) {
    const visit = (o: THREE.Object3D, above: THREE.Matrix4) => {
      if (o.matrixAutoUpdate) o.updateMatrix();
      const to = new THREE.Matrix4().multiplyMatrices(above, o.matrix);
      for (const c of o.children) visit(c, to);
      if (o instanceof THREE.InstancedMesh) {
        const back = to.clone().invert();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          tilt(m.premultiply(to), w);
          o.setMatrixAt(i, m.premultiply(back));
        }
        o.instanceMatrix.needsUpdate = true;
        o.computeBoundingSphere();
      } else if (o instanceof THREE.Mesh) {
        const g = bent(o.geometry, w, to);
        if (!g) return;
        o.geometry.dispose(); // one that others draw too goes to the GPU again
        made.push(o.geometry = g);
      }
    };
    visit(root, new THREE.Matrix4());
  }
  return () => { for (const g of made) g.dispose(); };
}

/** One of many alike, in the floor's frame: moved by the slope at its middle, and leaning with it. */
function tilt(m: THREE.Matrix4, w: Way) {
  const e = m.elements, x = e[12], z = e[14];
  if (!inside([x, z], w.grade!.ring) && !near([x, z], w.grade!.ring)) return;
  const D = 0.05, gx = (fall(w, x + D, z) - fall(w, x - D, z)) / (2 * D), gz = (fall(w, x, z + D) - fall(w, x, z - D)) / (2 * D);
  for (const k of [0, 4, 8]) e[k + 1] += gx * e[k] + gz * e[k + 2];
  e[13] += fall(w, x, z);
}

/** Metres to draw a prop of the floor higher, at x, z: null for a floor that is flat throughout. */
export const lift = (ways: Way[]) => ways.some((w) => w.grade?.on === "here") ? (x: number, z: number) => rise(ways.filter((w) => w.grade?.on === "here"), { x, z }) : null;
