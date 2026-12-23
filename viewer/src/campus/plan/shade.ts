// The shade at the feet of a floor's walls, made from the walls as they load: half as many bytes to fetch as baked.
import * as THREE from "three";
import { inside } from "../../geometry.ts";
import type { Point } from "../../../../schema/floorplan";
import type { Part } from "../../bin.ts";
import { floorMats } from "./floorLook.ts";

/** m the shade reaches from the wall, its height over the floor, and what it leaves of the floor's colour at the wall. */
const REACH = 0.7, UP = 0.12, DARK = 0.62;

/** A wall's run as single walls that each have their space, outlined by `ring`, on the side (dz, -dx): the side the shade falls on. */
export const sided = (run: Point[], ring: Point[], m: number): [Point, Point][] => run.slice(1).map((b, i) => {
  const a = run[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, probe = 0.07 * m / l;
  return inside([(a[0] + b[0]) / 2 + probe * (b[1] - a[1]), (a[1] + b[1]) / 2 - probe * (b[0] - a[0])], ring) ? [a, b] : [b, a];
});

/** `walls`: a floor's wall part, its int16 [ax, az, bx, bz, y0, y1] a wall. */
export function shade({ o, s }: Pick<Part, "o" | "s">, walls: Int16Array): THREE.Mesh {
  const n = walls.length / 6, pos = new Float32Array(12 * n), col = new Uint8Array(12 * n).fill(255), index = new Uint32Array(6 * n);
  for (let i = 0; i < n; i++) {
    const [ax, az, bx, bz] = [0, 1, 2, 3].map((k) => o[2 * (k % 2)] + (s[2 * (k % 2)] * walls[6 * i + k]) / 32767), k = REACH / (Math.hypot(bx - ax, bz - az) || 1);
    const dx = k * (bz - az), dz = -k * (bx - ax);
    pos.set([ax, UP, az, bx, UP, bz, bx + dx, UP, bz + dz, ax + dx, UP, az + dz], 12 * i);
    col.fill(DARK * 255, 12 * i, 12 * i + 6);
    index.set([0, 1, 2, 0, 2, 3].map((v) => 4 * i + v), 6 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return Object.assign(new THREE.Mesh(g, floorMats.shade), { name: "shade" });
}
