// The wall faces of a walked storey, floor to ceiling, and the wall over each door.
import * as THREE from "three";
import type { NavGraph, Point } from "../../../../../schema/floorplan";
import { SHELL_H } from "../../../campus/building.ts";
import type { BuiltFloor } from "../../../campus/scene";
import type { Cut } from "../../hall/plan.ts";
import { runs, type Opening } from "../partitions.ts";
import type { Tall } from "./decor.ts";
import { BAY, finishes } from "./finishes.ts";

/** Reuse walkClip's live door planes. Each original wall is a single textured
 * rectangle, so its baseboard and panelling disappear with the opened door. */
export function paneling(group: THREE.Group, walls: Float32Array, shell: number, f: BuiltFloor, graph: NavGraph, surround: Point[], gaps: Opening[], wall?: THREE.Mesh, cut?: Cut, tall?: Tall) {
  const pos: number[] = [], uv: number[] = [], color: number[] = [];
  function panel(x: number, z: number, dx: number, dz: number, low: number) {
    const length = Math.hypot(dx, dz);
    if (!length) return;
    const start = (x * dx + z * dz) / length;
    const light = 0.78 + 0.22 * Math.abs((dx + 0.35 * dz) / length);
    for (const [t, h] of [[0, low], [1, low], [1, SHELL_H], [0, low], [1, SHELL_H], [0, SHELL_H]]) {
      pos.push(x + t * dx, h, z + t * dz);
      uv.push((start + t * length) / BAY, h / SHELL_H);
      color.push(light, light, light);
    }
  }
  // In basements the glazed band over walkClip's sill gets a solid lining.
  for (let i = 0; i < (f.y < 0 ? walls.length : shell); i += 4)
    if (i < shell || !tall?.open(i)) panel(walls[i], walls[i + 1], walls[i + 2] - walls[i], walls[i + 3] - walls[i + 1], i < shell ? 0 : 1);
  // Avoid looking into empty space past a traced plan's movement bounds.
  surround.forEach(([x, z], i) => {
    const [bx, bz] = surround[(i + 1) % surround.length], dx = bx - x, dz = bz - z;
    for (const [a, b] of runs(gaps, x, z, dx, dz)) panel(x + a * dx, z + a * dz, (b - a) * dx, (b - a) * dz, 0);
  });
  // A doorway in the drawing breaks the whole wall up to the ceiling.
  // Fill only the space above the lintel.
  for (const n of graph.nodes) {
    if (n.floorId !== f.id || n.kind !== "door" || n.rot == null || cut?.inside(...n.point)) continue;
    const w = n.w ?? 1, dx = w * Math.cos(n.rot), dz = -w * Math.sin(n.rot);
    panel(n.point[0] - dx / 2, n.point[1] - dz / 2, dx, dz, 2.49);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  const source = wall?.material as THREE.Material | undefined;
  group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: finishes().wall, side: THREE.DoubleSide, vertexColors: true,
    clippingPlanes: source?.clippingPlanes ?? null, clipIntersection: true,
  })));
}
