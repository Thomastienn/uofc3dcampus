// Finishes for a single walked floor. The wall and room locations come from
// the plan. Materials, ceiling grid and sign design are illustrative.
import * as THREE from "three";
import type { NavGraph, Point, SignProp } from "../../../../schema/floorplan";
import { SHELL_H } from "../../campus/building.ts";
import type { BuiltFloor } from "../../campus/scene";
import { triangulate } from "../../geometry.ts";
import { signBoards } from "../../interior/placeSigns.ts";
import { pairOffset } from "../../interior/planProps/props.ts";
import { BAY, finishes, occlusion } from "./finishes.ts";
import type { Cut } from "../hall/plan.ts";
import { opened } from "./links.ts";
import { runs, shellStart, type Opening } from "./partitions.ts";
import type { Fixture } from "./lighting";
import type { tallScene } from "./tallScene.ts";

type Tall = Pick<NonNullable<ReturnType<typeof tallScene>>, "holes" | "open">;

export const CEILING = 3.2;

/** Shell edges are the closed rings from bakeBuilding, in drawing order.
 * Scanned plans with traced walls have no shell. Use their movement bounds.
 * `holes` (outlines of tall spaces) are cut from `ceiling`, not from the floor. */
export function slabPlan(walls: Float32Array, shell: number, holes: Point[][] = []) {
  const rings: Point[][] = [];
  let x = Infinity, z = Infinity, right = -Infinity, bottom = -Infinity;
  let east = 0, south = 0;
  for (let i = 0; i < walls.length; i += 4) {
    const ax = walls[i], az = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
    x = Math.min(x, ax, bx);
    right = Math.max(right, ax, bx);
    z = Math.min(z, az, bz);
    bottom = Math.max(bottom, az, bz);
    // Dominant wall bearing modulo a quarter turn, weighted by length.
    const a = 4 * Math.atan2(bz - az, bx - ax), length = Math.hypot(bx - ax, bz - az);
    east += length * Math.cos(a);
    south += length * Math.sin(a);
    if (i < shell) continue;
    const ring = rings.at(-1);
    if (!ring || ax !== walls[i - 2] || az !== walls[i - 1] || (ring[0][0] === ax && ring[0][1] === az)) rings.push([[ax, az]]);
    else ring.push([ax, az]);
  }
  const surround: Point[] = [];
  if (!rings.length) {
    surround.push([x, z], [right, z], [right, bottom], [x, bottom]);
    rings.push(surround);
  }
  const span = Math.max(right - x, bottom - z);
  const triangles = span > 0 ? triangulate(rings) : [];
  const ceiling = span > 0 && holes.length ? triangulate([...rings, ...holes]) : triangles;
  return { triangles, ceiling, surround, x, z, span, angle: Math.atan2(south, east) / 4 };
}

function slabs(group: THREE.Group, walls: Float32Array, plan: ReturnType<typeof slabPlan>, lights: Fixture[], cut?: Cut) {
  const { x, z, span, angle } = plan;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  function geometry(triangles: Point[][]) {
    const pos: number[] = [], uv: number[] = [], shade: number[] = [];
    for (const tri of triangles) for (const [px, pz] of tri) {
      const dx = px - x, dz = pz - z;
      pos.push(px, 0, pz);
      uv.push((dx * cos + dz * sin) / BAY, (dz * cos - dx * sin) / BAY);
      shade.push(dx / span, 1 - dz / span);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("uv1", new THREE.Float32BufferAttribute(shade, 2));
    return g;
  }
  const floor = geometry(plan.triangles), roof = plan.ceiling === plan.triangles ? floor : geometry(plan.ceiling);
  const aoMap = occlusion(walls, x, z, span, lights);
  // The hall's drawing replaces the floor under the court and the ceiling over the open hall (clip boxes, as walkClip's doorway).
  function slab(g: THREE.BufferGeometry, y: number, map: THREE.Texture, aoMapIntensity: number, away?: THREE.Plane[]) {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, aoMap, aoMapIntensity, side: THREE.DoubleSide,
      clippingPlanes: away ?? null, clipIntersection: true }));
    mesh.position.y = y;
    group.add(mesh);
  }
  slab(floor, 0.015, finishes().floor, 1, cut?.floor);
  slab(roof, CEILING, finishes().ceiling, 0.58, cut?.ceiling);
}

/** Reuse walkClip's live door planes. Each original wall is a single textured
 * rectangle, so its baseboard and panelling disappear with the opened door. */
function paneling(group: THREE.Group, walls: Float32Array, shell: number, f: BuiltFloor, graph: NavGraph, surround: Point[], gaps: Opening[], wall?: THREE.Mesh, cut?: Cut, tall?: Tall) {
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

/** Only sign documented room-to-hall doors. Each board faces the hall, using
 * the same outward normal that places the corresponding door model. */
export function doorSigns(f: BuiltFloor, graph: NavGraph, cut?: Cut) {
  const rooms = new Map(f.rooms.map(([label, , , id]) => [id, label]));
  const doors = new Map(graph.nodes.filter((n) => n.floorId === f.id && n.kind === "door").map((n) => [n.id, n]));
  const signs: SignProp[] = [];
  for (const edge of graph.edges) {
    if (edge.room) continue;
    const text = rooms.get(edge.from) ?? rooms.get(edge.to), door = doors.get(edge.to) ?? doors.get(edge.from);
    if (!text || door?.rot == null || cut?.inside(...door.point)) continue;
    const { point: [x, z], rot } = door;
    signs.push({ kind: "sign", text, place: "room", x: x + Math.sin(rot) * 0.122, z: z + Math.cos(rot) * 0.122,
      rot, y: 2.2, w: Math.min(0.94, 0.28 + text.length * 0.15), c: "#253b4a" });
    doors.delete(door.id);
  }
  return signs;
}

function hardware(group: THREE.Group, f: BuiltFloor, graph: NavGraph, walls: Float32Array, shell: number, lights: Fixture[], gaps: Opening[], cut?: Cut, tall?: Tall) {
  const pieces: THREE.Matrix4[] = [], colors: THREE.Color[] = [];
  const m = new THREE.Object3D();
  function bar(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: number) {
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = yaw;
    m.updateMatrix();
    pieces.push(m.matrix.clone());
    colors.push(new THREE.Color(color));
  }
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
  const signs = doorSigns(f, graph, cut);
  if (signs.length) {
    const boards = signBoards(signs);
    boards.place(() => 0);
    // Keep the room numbers below the existing fascias of named places.
    boards.mesh.scale.y = 0.8;
    boards.mesh.position.y = 2.2 * 0.2;
    group.add(boards.mesh);

    // The same label atlas on both sides of a perpendicular blade lets a
    // walker read numbers down the hall, without turning to face every door.
    const faces = [boards.mesh.geometry.clone(), boards.mesh.geometry.clone()];
    signs.forEach(({ x, z, rot }, i) => {
      const ux = Math.cos(rot), uz = -Math.sin(rot);
      const cx = x - ux * 0.494 - uz * 0.243, cz = z - uz * 0.494 + ux * 0.243;
      bar(cx, 2.35, cz, 0.045, 0.3, 0.54, rot, 0xb82a38);
      for (let j = 0; j < 2; j++) {
        const side = 2 * j - 1, pos = faces[j].getAttribute("position");
        for (let corner = 0; corner < 4; corner++) {
          const a = 0.024 * side, b = (corner === 1 || corner === 2 ? -0.265 : 0.265) * side;
          pos.setXYZ(4 * i + corner, cx + a * ux - b * uz, corner < 2 ? 2.23 : 2.47, cz + a * uz + b * ux);
        }
      }
    });
    for (const face of faces) group.add(new THREE.Mesh(face, boards.mesh.material));
  }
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

/** Attach a temporary interior. With no traced geometry leave the scanned plan alone.
 * `gaps`: the openings of links to other buildings, left out of the walls. */
export function decorate(f: BuiltFloor, graph: NavGraph, lights: Fixture[] = [], cut?: Cut, whole?: Tall, gaps: Opening[] = []) {
  const group = new THREE.Group(), hidden: THREE.Object3D[] = [];
  if (!f.walls?.length) return { dispose() {} };
  const plan = slabPlan(f.walls, shellStart(f), whole?.holes);
  if (!plan.triangles.length) return { dispose() {} };
  const { walls, shell, from } = opened(f.walls, shellStart(f), gaps);
  const tall = whole && { ...whole, open: (i: number) => whole.open(from[i / 4]) };
  const wall = f.group.getObjectByName("wall") as THREE.Mesh | undefined;
  slabs(group, walls, plan, lights, cut);
  paneling(group, walls, shell, f, graph, plan.surround, gaps, wall, cut, tall);
  hardware(group, f, graph, walls, shell, lights, gaps, cut, tall);
  for (const o of f.group.children) {
    const raster = o instanceof THREE.Mesh && o.geometry instanceof THREE.PlaneGeometry && o.position.y === 0.05;
    if (o.visible && (o === wall || raster)) {
      hidden.push(o);
      o.visible = false;
    }
  }
  f.group.add(group);
  const common = new Set<THREE.Texture>(Object.values(finishes()));
  return {
    dispose() {
      group.removeFromParent();
      for (const o of hidden) o.visible = true;
      const shared = new Set<THREE.BufferGeometry | THREE.Texture | THREE.Material>();
      for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        shared.add(mesh.geometry);
        if (mesh.material.map && !common.has(mesh.material.map)) shared.add(mesh.material.map);
        if (mesh.material.aoMap) shared.add(mesh.material.aoMap);
        shared.add(mesh.material);
      }
      for (const asset of shared) asset.dispose();
    },
  };
}
