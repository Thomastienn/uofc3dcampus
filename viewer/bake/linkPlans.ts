// The baked floors read offline as campus/load.ts builds them, without three.js meshes, and what stands at every link between two buildings.
// bake.ts writes the answers (data/doors.json, data/party_walls.json); links.ts lists them and walks through every one.
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { NavGraph } from "../../schema/floorplan";
import { buffers, parseBin, type BinFloor, type FloorParts } from "../src/bin.ts";
import type { BuiltFloor } from "../src/campus/scene";
import { readArea } from "../src/campus/selection/underTap.ts";
import { leadsBack, type Door } from "../src/explore/doors.ts";
import { local, meet, turned, world, type Grade, type Known, type Side } from "../src/explore/links/classify.ts";
import { outerWalls } from "../src/explore/indoor/walking/partitions.ts";
import { terrain } from "../src/map/ground/terrain.ts";
import { drawn } from "../src/route/graphs.ts";
import { inside } from "../src/geometry.ts";
import { ROOT } from "./groundFit.ts";

const json = <T>(file: string): T => JSON.parse(readFileSync(ROOT + "data/" + file, "utf8"));
function bin<H>(file: string) {
  const b = gunzipSync(readFileSync(ROOT + "data/bin/" + file)), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  return { buf, ...parseBin<H>(buf) };
}

export function plans() {
  const layout = json<{ buildings: Record<string, { center: [number, number] }> }>("layout.json").buildings;
  const land = terrain(json("terrain.json")), buildings = new Map<string, { floors: Map<string, BuiltFloor>; graph: NavGraph; base: number }>();
  function building(code: string) {
    let b = buildings.get(code);
    if (b) return b;
    const heads = bin<{ floors: BinFloor[] }>(code + ".bin").head.floors, { buf, body, head } = bin<FloorParts>(code + ".floors.bin");
    const floors = new Map(heads.map((h, i) => {
      const out: number[] = [];
      let shell = 0;
      for (const p of head.floors[i].parts) {
        if (p.name !== "wall" && p.name !== "shell") continue;
        const { pos } = buffers(buf, body, p);
        for (let j = 0; j < pos.length; j += 6) for (let k = 0; k < 4; k++) out.push(p.o[k % 2 ? 2 : 0] + p.s[k % 2 ? 2 : 0] * pos[j + k] / 32767);
        if (p.name === "wall") shell = out.length;
      }
      return [h.id, { ...h, walls: Float32Array.from(out), shell, areas: head.floors[i].areas?.map(readArea) } as unknown as BuiltFloor];
    }));
    const [x, z] = layout[code].center;
    buildings.set(code, b = { floors, graph: drawn(json(`graph/${code}.json`)), base: land.base(code) ?? land.y(x, z) });
    return b;
  }
  const floor = (id: string) => {
    const b = building(id.split("/")[0]), f = b.floors.get(id)!;
    return { f, graph: b.graph, y: b.base + f.y };
  };
  /** All floors of the campus, those of one building after another. */
  const all = () => Object.keys(layout).filter((code) => existsSync(ROOT + `data/bin/${code}.floors.bin`) && existsSync(ROOT + `data/graph/${code}.json`)).flatMap((code) => [...building(code).floors.keys()]);
  return { floor, all };
}
type Plans = ReturnType<typeof plans>;

type Fact = Omit<Known, "stairs" | "grade"> & { floors: string[]; stairs?: string; grade?: Omit<Grade, "on"> & { floor: string; osm?: string }; buried?: [number, number][] };
const manual = json<{ walked: { floor: string; label: string }[]; links: Fact[] }>("links_manual.json");

type Read = { space: string; label: string | null };
const { kinds, links: waysOut } = json<{ kinds: (Read & { kind: string })[]; links: Read[] }>("graph_manual.json");

/** A floor as classify.ts looks at it. */
export function side(p: Plans, id: string): Side {
  const { f, graph } = p.floor(id);
  const read = [...kinds.filter((k) => k.kind === "corridor"), ...waysOut].filter((r) => r.space.startsWith(id + "/")); // its halls, and its rooms a way leads over from
  const known = new Set([...manual.walked.filter((w) => w.floor === id), ...read].map((w) => w.label));
  return { walls: f.walls!, shell: f.shell!, areas: (f.areas ?? []).map((a) => a.label && known.has(a.label) ? { ...a, kind: "corridor" as const } : a),
    doors: graph.nodes.flatMap((n) => n.floorId === id && n.kind === "door" && n.rot != null ? [[...n.point, n.rot, n.w ?? 1] as [number, number, number, number]] : []) };
}

/** How far from a spot the middle of a link is, m. */
const off = ([x, z]: [number, number], d: Door) => Math.hypot(x - (d.at.x + d.inner.x) / 2, z - (d.at.z + d.inner.z) / 2);

/** What was read by eye of the link at d. Two floors may have several links: a fact with an `at` is about the nearest one. */
export function factOf(d: Door, doors: Door[], facts = manual.links) {
  const links = doors.filter((o) => o.floor === d.floor && o.to === d.to);
  return facts.find(({ floors, at }) => floors.includes(d.floor) && floors.includes(d.to!) && (!at || links.every((o) => off(at, d) <= off(at, o))));
}

const HALF = 3; // m to either side of a surveyed line: what is farther off is in a room beside the corridor, which slopes with it but keeps its own steps
/** Whether x, z lies on a slope that was surveyed: single ramps and edges read off floor `id`'s plan there are lines drawn across it. */
export const sloped = (id: string, x: number, z: number) => manual.links.some(({ grade: g }) => {
  if (g?.floor !== id || !inside([x, z], g.ring)) return false;
  const dx = g.to[0] - g.from[0], dz = g.to[1] - g.from[1], t = ((x - g.from[0]) * dx + (z - g.from[1]) * dz) / (dx * dx + dz * dz);
  return t > -0.05 && t < 1.05 && Math.abs((x - g.from[0]) * dz - (z - g.from[1]) * dx) < HALF * Math.hypot(dx, dz);
});

/** Put the way through on both doors of every link. */
export function findWays(p: Plans, doors: Door[]) {
  const sides = new Map<string, Side>(), of = (id: string) => sides.get(id) ?? sides.set(id, side(p, id)).get(id)!;
  for (const d of doors) {
    const back = d.to && !d.way && doors.find((o) => leadsBack(d, o));
    if (!back) continue;
    const m = factOf(d, doors);
    if (m?.out && m.floors[0] !== d.floor) continue; // read from its first floor
    const way = meet(of(d.floor), of(d.to!), d.inner, d.at, p.floor(d.to!).y - p.floor(d.floor).y,
      m && { ...m, grade: m.grade && { on: m.grade.floor === d.floor ? "here" : "there", from: m.grade.from, to: m.grade.to, ring: m.grade.ring }, stairs: m.stairs && (m.stairs === d.floor ? "here" : "there"), trim: m.trim && (m.floors[0] === d.floor ? m.trim : [m.trim[1], m.trim[0]]), clear: m.clear && (m.floors[0] === d.floor ? m.clear : [m.clear[1], m.clear[0]]) } as Known);
    if (!way) continue;
    // two links through one opening are one way
    const twin = doors.find((o) => o.way && o.floor === d.floor && o.to === d.to && o.way.ux * way.ux + o.way.uz * way.uz > 0.99 && way.stretches.some((r) => {
      const [t, s] = local(o.way!, ...world(way, (r.t[0] + r.t[1]) / 2, 0));
      return Math.abs(s) < 1 && o.way!.stretches.some((q) => t > q.t[0] && t < q.t[1]);
    }))?.way;
    d.way = twin ?? way, back.way = turned(d.way);
  }
}

const BEHIND = 1.2, LEVEL = 2.2, PART = 0.25; // m: the widest gap to another building that is one wall, how much higher or lower its floor can be, and the step along the wall

/** Per floor, the outer walls with a floor of another building right behind them, or the ground (`buried`): [ax, az, bx, bz] each, that building to the (dz, -dx) of it. */
export function partyWalls(p: Plans) {
  const floors = p.all().map((id) => {
    const { f, y } = p.floor(id), walls = outerWalls(f), xs = walls.filter((_, i) => !(i % 2)), zs = walls.filter((_, i) => i % 2);
    return { id, code: id.split("/")[0], y, walls, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const within = (w: Float32Array, x: number, z: number) => {
    let odd = false;
    for (let i = 0; i < w.length; i += 4) if (w[i + 1] > z !== w[i + 3] > z && x < w[i] + (w[i + 2] - w[i]) * (z - w[i + 1]) / (w[i + 3] - w[i + 1])) odd = !odd;
    return odd;
  };
  return Object.fromEntries(floors.flatMap((a) => {
    const near = floors.filter((b) => b.code !== a.code && Math.abs(b.y - a.y) < LEVEL && b.x0 < a.x1 + BEHIND && b.x1 > a.x0 - BEHIND && b.z0 < a.z1 + BEHIND && b.z1 > a.z0 - BEHIND);
    const under = manual.links.flatMap((l) => (l.buried && l.floors.includes(a.id) ? [l.buried] : []));
    if (!near.length && !under.length) return [];
    const out: number[] = [];
    for (let i = 0; i < a.walls.length; i += 4) {
      const [ax, az, bx, bz] = a.walls.subarray(i, i + 4), l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / PART);
      if (l < 0.05) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l, mid = [(ax + bx) / 2, (az + bz) / 2], sign = within(a.walls, mid[0] + 0.03 * uz, mid[1] - 0.03 * ux) ? -1 : 1; // outside
      const hit = Array.from({ length: n }, (_, k) => [0.3, 0.75, BEHIND].some((d) => {
        const x = ax + (k + 0.5) * l / n * ux + sign * d * uz, z = az + (k + 0.5) * l / n * uz - sign * d * ux;
        return under.some((r) => inside([ax + (k + 0.5) * l / n * ux, az + (k + 0.5) * l / n * uz], r)) || near.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && within(b.walls, x, z));
      }));
      for (let k = 0, from = -1; k <= n; k++) {
        if (hit[k] && from < 0) from = k;
        if (hit[k] || from < 0) continue;
        const [p0, p1] = (sign > 0 ? [from, k] : [k, from]).map((j) => [ax + j * l / n * ux, az + j * l / n * uz]);
        out.push(...[...p0, ...p1].map((v) => Math.round(v * 100) / 100));
        from = -1;
      }
    }
    return out.length ? [[a.id, out]] : [];
  }));
}
