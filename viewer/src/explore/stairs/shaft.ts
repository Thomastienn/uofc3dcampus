// What a stairwell needs besides its flights (interior/stair.ts): the sides of the hole between a ceiling and the floor above it,
// a rail round the hole, a board that says which floor is next, and lids until the floor behind is drawn. Metres over the floor walked.
import * as THREE from "three";
import type { Point, SignProp } from "../../../../schema/floorplan";
import { signBoards } from "../../interior/placeSigns.ts";
import { Parts } from "../hall/parts.ts";
import type { Storey } from "./storey.ts";
import { nearby } from "../indoor/nearby.ts";
import { holesIn, span, within, type Well } from "./wells.ts";

const SIDE = 0xd9d6cc, RAIL = 0x4a4d50, LID = 0xe9e8e3, PLATE = 0x9c958c, BOARD = "#253b4a";
const BIT = 0.1, RAIL_H = 1.07; // m: how finely an edge is looked at, and the rail's height

/** The outline of convex shapes laid over each other, as [ax, az, bx, bz, nx, nz], the unit vector pointing out. `keep`: asked per bit of edge. */
export function rim(holes: Point[][], keep: (x: number, z: number, nx: number, nz: number) => boolean = () => true) {
  const out: number[][] = [], by = nearby(holes.length, (i) => span(holes[i]));
  for (const h of holes) {
    const turn = Math.sign(h.reduce((s, [x, z], i) => s + x * h[(i + 1) % h.length][1] - h[(i + 1) % h.length][0] * z, 0));
    h.forEach(([ax, az], i) => {
      const [bx, bz] = h[(i + 1) % h.length], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / BIT));
      if (l < 0.02) return;
      const nx = turn * (bz - az) / l, nz = -turn * (bx - ax) / l;
      let from = -1;
      for (let k = 0; k <= n; k++) {
        const t = (k + 0.5) / n, x = ax + t * (bx - ax), z = az + t * (bz - az);
        const edge = k < n && !by(x, z, x, z, 0.03).some((o) => holes[o] !== h && within(holes[o], x + 0.03 * nx, z + 0.03 * nz)) && keep(x, z, nx, nz);
        if (edge && from < 0) from = k;
        if (edge || from < 0) continue;
        const p = from / n, q = k / n;
        out.push([ax + p * (bx - ax), az + p * (bz - az), ax + q * (bx - ax), az + q * (bz - az), nx, nz]);
        from = -1;
      }
    });
  }
  return out;
}

const solid = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function flat(parts: Parts, color: number, rings: Point[][], y: number) {
  for (const r of rings) parts.face(color, ...r.map(([x, z]): [number, number, number] => [x, y, z]));
}

/** `walls`: the floor's, [ax, az, bx, bz, ...]: an edge along one needs no rail. `level(id)`: a floor's number on the boards. */
export function shafts(all: Well[], floor: string, on: Storey, walls: Float32Array, ceiling: number, level: (id: string) => string) {
  const group = new THREE.Group(), lids = new Map<string, THREE.Mesh>(), parts = new Parts();
  const lid = (id: string, color: number, rings: Point[][], y: number) => {
    const p = new Parts();
    flat(p, color, rings, y);
    const mesh = p.mesh(solid());
    lids.set(id, mesh);
    group.add(mesh);
  };
  for (const to of new Set(on.up.map((w) => w.to))) {
    const mine = on.up.filter((w) => w.to === to), holes = holesIn(all, to, floor), { rise } = mine[0];
    for (const [ax, az, bx, bz] of rim(holes)) parts.wall(SIDE, ax, az, bx, bz, ceiling, rise);
    lid(to, LID, holes, rise - 0.03);
  }
  for (const from of new Set(on.down.map((w) => w.from))) lid(from, PLATE, holesIn(all, floor, from), -0.03);

  const wallsBy = nearby(walls.length / 4, (k) => walls.subarray(4 * k, 4 * k + 4));
  const beside = (x: number, z: number) => {
    for (const k of wallsBy(x, z, x, z, 0.3)) {
      const i = 4 * k;
      const dx = walls[i + 2] - walls[i], dz = walls[i + 3] - walls[i + 1], l2 = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - walls[i]) * dx + (z - walls[i + 1]) * dz) / l2));
      if (Math.hypot(walls[i] + t * dx - x, walls[i + 1] + t * dz - z) < 0.3) return true;
    }
    return false;
  };
  // no rail where one walks on or off a stair, nor along a wall
  const open = (x: number, z: number, nx: number, nz: number) => on.ground(x + 0.1 * nx, z + 0.1 * nz, 0) === 0
    && on.ground(x - 0.12 * nx, z - 0.12 * nz, 0) == null && !beside(x, z);
  for (const [ax, az, bx, bz, nx, nz] of rim(holesIn(all, floor), open)) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.1)), o = 0.05;
    if (l < 0.25) continue;
    for (const y of [RAIL_H, 0.55]) for (const d of [-0.02, 0.02]) parts.wall(RAIL, ax + (o + d) * nx, az + (o + d) * nz, bx + (o + d) * nx, bz + (o + d) * nz, y - 0.05, y);
    for (let k = 0; k <= n; k++) {
      const x = ax + k / n * (bx - ax) + o * nx, z = az + k / n * (bz - az) + o * nz;
      parts.box(RAIL, x - 0.02, 0, z - 0.02, x + 0.02, RAIL_H, z + 0.02);
    }
  }
  if (parts.pos.length) group.add(parts.mesh(solid()));

  // over the landing where a stair turns: the floor ahead of whoever climbs to it, and the one ahead of whoever comes down
  const signs = on.up.flatMap(({ slopes, rise, prop: { runs = [] }, from, to, line }): SignProp[] => {
    if (runs.length < 2) return [];
    const { head } = slopes[0], a = runs[0], b = runs[runs.length - 1], land = line.filter(([, y]) => Math.abs(y - head) < 0.01).slice(1, 3);
    const far = Math.max(...slopes.filter((s) => s.foot === s.head && Math.abs(s.head - head) < 0.01 && s.w > 0.5).map((s) => (s.x - a.x) * Math.sin(a.rot) + (s.z - a.z) * Math.cos(a.rot) + s.d / 2 * Math.abs(Math.cos(s.rot - a.rot))));
    if (!Number.isFinite(far) || land.length < 2 || Math.cos(a.rot - b.rot) > -0.9) return [];
    const at = (x: number, z: number) => { // on the wall behind the landing, in line with a flight
      const u = (x - a.x) * Math.sin(a.rot) + (z - a.z) * Math.cos(a.rot), more = far - u - 0.06;
      return { x: x + more * Math.sin(a.rot), z: z + more * Math.cos(a.rot) };
    };
    const board = (text: string, x: number, z: number): SignProp => ({ kind: "sign", place: "room", text, c: BOARD, ...at(x, z), rot: a.rot + Math.PI, y: Math.min(head + 1.75, rise + 1.4), w: 0.95 });
    return [board(`Floor ${level(to)} ↑`, a.x, a.z), board(`Floor ${level(from)} ↓`, b.x, b.z)];
  });
  const boards = signs.length ? signBoards(signs) : null;
  if (boards) boards.place(() => 0), group.add(boards.mesh);
  return {
    group,
    /** The floors drawn besides this one: the stairs to them are open. */
    open(ids: Set<string>) { for (const [id, m] of lids) m.visible = !ids.has(id); },
    dispose() {
      group.removeFromParent();
      boards?.mesh.material.map?.dispose();
      for (const m of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) m.geometry.dispose(), m.material.dispose();
    },
  };
}
