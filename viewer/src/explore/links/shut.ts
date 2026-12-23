// Links to another building that are no way indoors (classify.ts `shut`), as a walker sees them: a pair of shut doors in the outer wall
// with that building's name over them. Where they stand comes from the plans. The frame, doors and sign are illustrative.
import * as THREE from "three";
import type { SignProp } from "../../../../schema/floorplan";
import { signBoards } from "../../interior/placeSigns.ts";
import type { Threshold } from "../doors.ts";
import { Parts } from "../hall/parts.ts";
import type { World } from "../motion";
import type { Opening } from "../indoor/walking/partitions.ts";

const HALF = 0.95, HEAD = 2.4, CEILING = 3.2; // m: half width and height of an opening, the ceiling above it (decor.ts)
const WALL = 0xe4dfd3, FRAME = 0x9aa4a8, LEAF = 0xb98a5a, PUSH = 0x8d9699;

/** Where a link leaves a floor: the middle of its opening in the outer wall, (ux, uz) pointing out of it. */
export interface Link { t: Threshold; name: string; x: number; z: number; ux: number; uz: number; half: number; gap: Opening }

/** The outer wall ahead of a link's landing. `walls` from `shell` on are the outer ones. */
export function linkAt(t: Threshold, name: string, walls: Float32Array, shell: number, world: World): Link {
  let far = 3, found = false, ux = t.ux, uz = t.uz;
  for (let i = shell; i < walls.length; i += 4) {
    const ax = walls[i] - t.x, az = walls[i + 1] - t.z, dx = walls[i + 2] - walls[i], dz = walls[i + 3] - walls[i + 1];
    const across = t.ux * dz - t.uz * dx, s = (ax * dz - az * dx) / across, k = (ax * t.uz - az * t.ux) / across;
    if (!(s > 0 && s < far && k >= 0 && k <= 1)) continue;
    far = s;
    found = true;
    // square to the wall, unless the link runs along it
    const l = Math.hypot(dx, dz) * Math.sign(across), flat = Math.abs(across / l) < 0.7;
    ux = flat ? t.ux : dz / l;
    uz = flat ? t.uz : -dx / l;
  }
  if (!found) far = 0.69; // the wall the landing stops at: indoorSide's 0.55 and the camera's 0.14
  // no wider than the corridor it ends
  const side = (s: number) => HALF * world.boom(t.x, t.z, s * uz * HALF, -s * ux * HALF);
  const half = Math.max(0.5, Math.min(HALF, side(1) + 0.1, side(-1) + 0.1));
  const x = t.x + far * t.ux, z = t.z + far * t.uz, back = far - 0.1, deep = (back + 0.3) / 2, mid = 0.3 - deep;
  return { t, name, x, z, ux, uz, half, gap: { x: x + mid * ux, z: z + mid * uz, rot: Math.atan2(ux, uz), half, deep, framed: true } };
}

const solid = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** A box in an opening's own frame: `a` across it, `y` up, `d` out of the building, as low and high pairs. */
function block(parts: Parts, l: Link, color: number, [a0, a1]: number[], [y0, y1]: number[], [d0, d1]: number[]) {
  const p = (a: number, y: number, d: number): [number, number, number] => [l.x + a * l.uz + d * l.ux, y, l.z - a * l.ux + d * l.uz];
  for (const d of [d0, d1]) parts.face(color, p(a0, y0, d), p(a1, y0, d), p(a1, y1, d), p(a0, y1, d));
  for (const a of [a0, a1]) parts.face(color, p(a, y0, d0), p(a, y0, d1), p(a, y1, d1), p(a, y1, d0));
  for (const y of [y0, y1]) parts.face(color, p(a0, y, d0), p(a1, y, d0), p(a1, y, d1), p(a0, y, d1));
}

/** The frame, name sign and shut doors of each of them. */
export function shutDoors(links: Link[]) {
  const group = new THREE.Group();
  const each = links.map((l) => {
    const { name, x, z, ux, uz, half } = l, all = new THREE.Group(), frame = new Parts(), doors = new Parts();
    for (const s of [-1, 1]) {
      block(frame, l, FRAME, [s * half, s * (half + 0.07)], [0, HEAD], [-0.12, 0.12]);
      block(doors, l, LEAF, [s * 0.01, s * half], [0.02, HEAD], [-0.03, 0.03]);
      block(doors, l, PUSH, [s * 0.12, s * (half - 0.12)], [1, 1.06], [-0.1, -0.05]);
    }
    block(frame, l, FRAME, [-half - 0.07, half + 0.07], [HEAD, HEAD + 0.07], [-0.12, 0.12]);
    block(frame, l, WALL, [-half - 0.07, half + 0.07], [HEAD + 0.07, CEILING], [-0.06, 0.06]);
    const leaves = doors.mesh(solid()), sign: SignProp = { kind: "sign", place: "room", text: name, c: "#253b4a",
      x: x - 0.14 * ux, z: z - 0.14 * uz, rot: Math.atan2(-ux, -uz), y: HEAD + 0.14, w: Math.min(2 * half, 0.4 + 0.13 * name.length) };
    const board = signBoards([sign]);
    board.place(() => 0);
    all.add(frame.mesh(solid()), leaves, board.mesh);
    group.add(all);
    return { all, board };
  });
  return {
    group,
    dispose() {
      group.removeFromParent();
      for (const { all, board } of each) {
        board.mesh.material.map?.dispose();
        for (const m of all.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) { m.geometry.dispose(); m.material.dispose(); }
      }
    },
  };
}
