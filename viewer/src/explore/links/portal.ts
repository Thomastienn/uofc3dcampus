// What is drawn at the way to the next building besides the two plans: the slope between two heights, that building's name on a board
// hung from the ceiling, and soft light behind the way until its floor is there. Illustrative, but for where it stands.
import * as THREE from "three";
import type { SignProp } from "../../../../schema/floorplan";
import { signBoards } from "../../interior/placeSigns.ts";
import { Parts } from "../hall/parts.ts";
import { BAY, finishes } from "../indoor/surfaces/textures/finishes.ts";
import { accent } from "../indoor/surfaces/palette.ts";
import { CEILING } from "../indoor/surfaces/slabs.ts";
import { wallV } from "../indoor/surfaces/textures/walls.ts";
import { world, type Way } from "./classify.ts";
import { breadth, lifted, LOBBY } from "./passage.ts";

const LIGHT = 0xfbf7ec, WALL = 0xe4dfd3, FLOOR = 0xb9b4aa, CEIL = 0xe9e8e3, ROD = 0x4c5459;
type V = [number, number, number];

/** Textured quads in a building's own finish. */
class Quads {
  pos: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  /** Corners in order with their texture coordinates. */
  add(light: number, corners: [V, number, number][]) {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [p, u, v] = corners[k];
      this.pos.push(...p);
      this.uv.push(u, v);
      this.col.push(light, light, light);
    }
  }
  mesh(map: THREE.Texture) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide }));
  }
}

/** The slope or flight on this floor, with its walls and, where it climbs, the ceiling over it. */
function slope(w: Way, building: string) {
  const { length, steps } = w.slope!, [t0, t1] = breadth(w), maps = finishes(building), h = w.step, floor = new Quads(), wall = new Quads(), ceiling = new Quads();
  const at = (t: number, y: number, s: number): V => { const [x, z] = world(w, t, s); return [x, y, z]; };
  const flat = (q: Quads, light: number, y0: number, s0: number, y1: number, s1: number) =>
    q.add(light, [[t0, y0, s0], [t1, y0, s0], [t1, y1, s1], [t0, y1, s1]].map(([t, y, s]) => [at(t, y, s), t / BAY, s / BAY]));
  /** A wall across the way (t0 to t1 at one s) or along it (one t), between heights. */
  const upright = (ta: number, sa: number, tb: number, sb: number, low: [number, number], high: [number, number]) => wall.add(ta === tb ? 0.92 : 0.85,
    [[ta, low[0], sa], [tb, low[1], sb], [tb, high[1], sb], [ta, high[0], sa]].map(([t, y, s]) => [at(t, y, s), (t + s) / BAY, wallV("room", Math.max(0.2, Math.min(CEILING, y)))]));
  if (steps) {
    const n = Math.max(1, Math.round(Math.abs(h) / 0.17)), run = length / n;
    for (let i = 0; i < n; i++) {
      const s = -length + i * run, y = h * (i + 1) / n, was = h * i / n;
      flat(floor, i % 2 ? 0.94 : 1, y, s, y, s + run);
      flat(floor, 0.7, was, s, y, s);
    }
  } else flat(floor, 0.96, 0.017, -length, h, 0);
  for (const t of [t0, t1]) upright(t, -length, t, 0, [0, Math.min(0, h)], [0, Math.max(0, h)]);
  if (lifted(w)) {
    flat(ceiling, 0.9, h + CEILING, -length, h + CEILING, 0);
    for (const t of [t0, t1]) upright(t, -length, t, 0, [CEILING, CEILING], [h + CEILING, h + CEILING]);
    upright(t0, -length, t1, -length, [CEILING, CEILING], [h + CEILING, h + CEILING]);
  } else upright(t0, 0, t1, 0, [Math.min(CEILING, h + CEILING), Math.min(CEILING, h + CEILING)], [Math.max(CEILING, h + CEILING), Math.max(CEILING, h + CEILING)]);
  return [floor.mesh(maps.corridor), wall.mesh(maps.wall), ...ceiling.pos.length ? [ceiling.mesh(maps.ceiling)] : []];
}

/** Behind the opening: the passage going on into light. Colours run from the finish at the line to LIGHT. */
function veil(w: Way) {
  const parts = new Parts();
  for (const r of w.stretches) {
    const [t0, t1] = r.t, from = Math.max(r.near, 0), to = Math.max(from, r.far) + LOBBY;
    const at = (t: number, y: number, s: number): V => { const [x, z] = world(w, t, s); return [x, y, z]; };
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, mix = (c: number) => new THREE.Color(c).lerp(new THREE.Color(LIGHT), (i + 1) / n).getHex();
      parts.face(mix(FLOOR), at(t0, 0.01, a), at(t1, 0.01, a), at(t1, 0.01, b), at(t0, 0.01, b));
      parts.face(mix(CEIL), at(t0, CEILING, a), at(t1, CEILING, a), at(t1, CEILING, b), at(t0, CEILING, b));
      for (const t of [t0, t1]) parts.face(mix(WALL), at(t, 0, a), at(t, 0, b), at(t, CEILING, b), at(t, CEILING, a));
    }
    parts.face(LIGHT, at(t0, 0, to), at(t1, 0, to), at(t1, CEILING, to), at(t0, CEILING, to));
  }
  return parts.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** Outward planes round the first way that climbs under a lifted ceiling: with clipIntersection they cut the building's other floors out of it. */
export function shaft(ways: Way[]) {
  // shortcut: one, as a material takes one box; more if two such ways ever leave one floor
  const w = ways.find(lifted);
  if (!w) return null;
  const [t0, t1] = breadth(w), plane = (nx: number, nz: number, [x, z]: number[]) => new THREE.Plane(new THREE.Vector3(nx, 0, nz), -(nx * x + nz * z));
  return [plane(w.uz, -w.ux, world(w, t1, 0)), plane(-w.uz, w.ux, world(w, t0, 0)), plane(w.ux, w.uz, world(w, 0, LOBBY)), plane(-w.ux, -w.uz, world(w, 0, -w.slope!.length))];
}

/** `names`: the building each way leads to. */
export function portals(ways: Way[], names: string[], building: string) {
  const group = new THREE.Group(), rods = new Parts();
  const signs = ways.map((w, i): SignProp => {
    const wide = w.stretches.reduce((a, b) => (b.t[1] - b.t[0] > a.t[1] - a.t[0] ? b : a)), t = (wide.t[0] + wide.t[1]) / 2, s = Math.min(wide.near, 0) - 0.3;
    const width = Math.min(wide.t[1] - wide.t[0] - 0.2, 0.4 + 0.13 * names[i].length), y = CEILING - 0.62 + (lifted(w) ? w.step : 0), [x, z] = world(w, t, s);
    for (const k of [-1, 1]) {
      const [px, pz] = world(w, t + k * width * 0.4, s + 0.01), [qx, qz] = world(w, t + k * width * 0.4 + 0.02, s + 0.01);
      rods.wall(ROD, px, pz, qx, qz, y + 0.36, y + 0.62);
    }
    return { kind: "sign", place: "room", text: names[i], c: accent(building), x, z, rot: Math.atan2(-w.ux, -w.uz), y, w: width };
  });
  const veils = ways.map(veil);
  for (const m of [...veils, ...ways.flatMap((w) => (w.slope?.on === "here" ? slope(w, building) : []))]) group.add(m);
  const board = signs.length ? signBoards(signs) : null;
  if (board) board.place(() => 0), group.add(board.mesh, rods.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  return {
    group,
    /** Whether the next building's floor is drawn behind way i. */
    open(i: number, on: boolean) { veils[i].visible = !on; },
    dispose() {
      group.removeFromParent();
      board?.mesh.material.map?.dispose();
      for (const m of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) m.geometry.dispose(), m.material.dispose();
    },
  };
}
