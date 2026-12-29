// Everything on a walked storey made of plain bars, in one instanced mesh: lamps, window bars and door frames.
import * as THREE from "three";
import { SILL } from "../../../campus/building.ts";
import type { BuiltFloor } from "../../../campus/scene";
import { doorHalf } from "../../../interior/planProps/props.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Fixture } from "../lighting";
import type { Tall } from "./decor.ts";
import type { DoorSet } from "./doorSets.ts";
import type { Face } from "./faces.ts";
import { accent, look } from "./palette.ts";
import { lookOf, type Style } from "./looks.ts";
import { within } from "../nearby.ts";
import { CEILING } from "./slabs.ts";

/** One box: its centre, size, turn about the up axis and colour. */
type Bar = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: number) => void;

export function hardware(group: THREE.Group, f: BuiltFloor, walls: Float32Array, shell: number, lights: Fixture[], all: Face[], doors: DoorSet[], { finish, rooms }: Style, cut?: Cut, tall?: Tall) {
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
  const lamps = (f.areas ?? []).flatMap((a) => { const kind = lookOf(rooms, a)?.lamps; return kind ? [{ kind, has: within(a.ring) }] : []; });
  if (finish !== "plain") for (const { x, z, length, yaw } of lights) {
    const kind = lamps.find((r) => r.has(x, z))?.kind;
    if (kind === "panels") { // set into the ceiling
      bar(x, CEILING - 0.015, z, 1.24, 0.03, 0.64, yaw, 0xc9cccb);
      bar(x, CEILING - 0.025, z, 1.18, 0.03, 0.58, yaw, 0xfffef4);
      continue;
    }
    if (kind === "spots") {
      for (const s of [-1, 0, 1]) bar(x + s * length / 2 * Math.cos(yaw), CEILING - 0.015, z - s * length / 2 * Math.sin(yaw), 0.18, 0.03, 0.18, yaw, 0xfffef4);
      continue;
    }
    bar(x, CEILING - 0.04, z, length, 0.08, 0.22, yaw, 0x949998);
    bar(x, CEILING - 0.085, z, length - 0.04, 0.025, 0.19, yaw, 0xfffef4);
  }
  // walls that photos show without windows, drawn on the outer wall's own line: no bars on them
  const whole = all.filter((w) => !w.panes.length && lookOf(rooms, w.space)?.windows);
  const on = (w: Face, px: number, pz: number) => {
    const s = (px - w.x) * w.ux + (pz - w.z) * w.uz;
    return s > 0 && s < w.length && Math.abs((px - w.x) * w.uz - (pz - w.z) * w.ux) < 0.2;
  };
  if (f.y >= 0) for (let i = shell; i < walls.length; i += 4) {
    const x = walls[i], z = walls[i + 1], dx = walls[i + 2] - x, dz = walls[i + 3] - z;
    const length = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
    if (length < 0.2 || cut?.inside(x + dx / 2, z + dz / 2) || tall?.open(i)) continue; // no windows along a void
    const count = Math.ceil(length / 1.8);
    const along = whole.filter((w) => length < 0.4 || Math.abs(dx * w.uz - dz * w.ux) < 0.1 * length); // a short jog in it too, but not a partition that ends here
    for (let j = 0; j < count; j++) {
      if (along.some((w) => on(w, x + dx * (j + 0.5) / count, z + dz * (j + 0.5) / count))) continue;
      const mid = (j + 0.5) / count; // the rails in lengths: one that long cannot follow a floor that slopes part of the way (links/bend.ts)
      bar(x + dx * mid, 1, z + dz * mid, length / count, 0.07, 0.17, rot, 0x727676);
      bar(x + dx * mid, 2.84, z + dz * mid, length / count, 0.05, 0.088, rot, 0x505b60);
      bar(x + dx * j / count, 2.1, z + dz * j / count, 0.052, 2.2, 0.095, rot, 0x546069);
    }
  }
  // glass from the floor up: the bars go down to it
  for (const { x, z, ux, uz, nx, nz, panes } of all) for (const { from, to, deep, full } of panes) if (full) {
    const count = Math.ceil((to - from) / 1.8);
    for (let j = 0; j <= count; j++) {
      const s = from + (to - from) * j / count;
      bar(x + ux * s - nx * deep, SILL / 2, z + uz * s - nz * deep, 0.052, SILL, 0.095, Math.atan2(-uz, ux), 0x546069);
    }
  }
  const building = f.id.split("/")[0], frame = new THREE.Color(look(building).frame).getHex(), head = new THREE.Color(accent(building)).getHex();
  for (const { x, z, rot, w, width, sides: [low, high] } of doors) {
    const half = doorHalf(w), outer = Math.max(half * 2 + 0.13, width + 0.018), jamb = outer / 2 - half;
    // Trim outside the opening stays visible when the nearest door opens. It wraps the wall, a little proud of both faces.
    const mid = (low.off + high.off) / 2, deep = high.off - low.off + 0.05, cx = x + Math.sin(rot) * mid, cz = z + Math.cos(rot) * mid;
    for (const s of [-1, 1]) {
      const dx = s * (half + jamb / 2);
      bar(cx + Math.cos(rot) * dx, 1.08, cz - Math.sin(rot) * dx, jamb, 2.16, deep, rot, frame);
    }
    bar(cx, 2.17, cz, outer, 0.06, deep, rot, frame);
    bar(cx, 2.25, cz, outer, 0.1, deep, rot, head);
  }
  if (!pieces.length) return;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ toneMapped: false }), pieces.length);
  pieces.forEach((mx, i) => { mesh.setMatrixAt(i, mx); mesh.setColorAt(i, colors[i]); });
  group.add(mesh);
}
