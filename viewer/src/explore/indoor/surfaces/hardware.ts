// Everything on a walked storey made of plain bars, in one instanced mesh: lamps, window bars and door frames.
import * as THREE from "three";
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { pairOffset } from "../../../interior/planProps/props.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Fixture } from "../lighting";
import type { Opening } from "../partitions.ts";
import type { Tall } from "./decor.ts";
import { roomSigns } from "./roomSigns.ts";
import { CEILING } from "./slabs.ts";

/** One box: its centre, size, turn about the up axis and colour. */
export type Bar = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: number) => void;

export function hardware(group: THREE.Group, f: BuiltFloor, graph: NavGraph, walls: Float32Array, shell: number, lights: Fixture[], gaps: Opening[], cut?: Cut, tall?: Tall) {
  const pieces: THREE.Matrix4[] = [], colors: THREE.Color[] = [];
  const m = new THREE.Object3D();
  const bar: Bar = (x, y, z, w, h, d, yaw, color) => {
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = yaw;
    m.updateMatrix();
    pieces.push(m.matrix.clone());
    colors.push(new THREE.Color(color));
  };
  for (const { x, z, length, yaw } of lights) {
    bar(x, CEILING - 0.04, z, length, 0.08, 0.22, yaw, 0x949998);
    bar(x, CEILING - 0.085, z, length - 0.04, 0.025, 0.19, yaw, 0xfffef4);
  }
  if (f.y >= 0) for (let i = shell; i < walls.length; i += 4) {
    const x = walls[i], z = walls[i + 1], dx = walls[i + 2] - x, dz = walls[i + 3] - z;
    const length = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
    if (length < 0.2 || cut?.inside(x + dx / 2, z + dz / 2) || tall?.open(i)) continue; // no windows along a void
    bar(x + dx / 2, 1, z + dz / 2, length, 0.07, 0.17, rot, 0x727676);
    bar(x + dx / 2, 2.84, z + dz / 2, length, 0.05, 0.088, rot, 0x505b60);
    const count = Math.ceil(length / 1.8);
    for (let j = 0; j < count; j++)
      bar(x + dx * j / count, 2.1, z + dz * j / count, 0.052, 2.2, 0.095, rot, 0x546069);
  }
  roomSigns(group, f, graph, bar, cut);
  for (const n of graph.nodes) {
    if (n.floorId !== f.id || n.kind !== "door" || n.rot == null || cut?.inside(...n.point)) continue;
    const { point: [x, z], rot } = n, half = 0.46 + pairOffset(n.w);
    if (gaps.some((g) => Math.hypot(g.x - x, g.z - z) < 1.2)) continue; // a link has its own frame
    const width = Math.max(half * 2 + 0.13, (n.w ?? 0) + 0.018);
    const jamb = width / 2 - half;
    // Trim outside the opening stays visible when the nearest door opens.
    for (const s of [-1, 1]) {
      const dx = s * (half + jamb / 2);
      bar(x + Math.cos(rot) * dx, 1.08, z - Math.sin(rot) * dx, jamb, 2.16, 0.165, rot, 0x4b4642);
      const edge = s * (n.w ?? 1) / 2;
      bar(x + Math.cos(rot) * edge, 2.85, z - Math.sin(rot) * edge, 0.045, 0.71, 0.15, rot, 0xdad3c5);
    }
    bar(x, 2.17, z, width, 0.055, 0.165, rot, 0x393437);
    bar(x, 2.35, z, width, 0.31, 0.21, rot, 0xb82a38);
  }
  if (!pieces.length) return;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), pieces.length);
  pieces.forEach((mx, i) => { mesh.setMatrixAt(i, mx); mesh.setColorAt(i, colors[i]); });
  group.add(mesh);
}
