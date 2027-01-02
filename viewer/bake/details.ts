// Part of ground.ts: the small details of the map (src/map/ground/details/), what photos show and what is guessed, for scenery.bin. Reads the
// exterior and artwork models, props.json (bake.ts: the plans' exits) and osm_paths.json (OpenStreetMap's entrances).
import { existsSync, readdirSync } from "node:fs";
import type { Point } from "../../schema/floorplan";
import { latLonToWorld } from "../src/campus/model.ts";
import { footing } from "../src/explore/footing.ts";
import { guess } from "../src/map/ground/details/guess.ts";
import { CENTRE } from "../src/map/ground/details/seen/centre.ts";
import { NORTH } from "../src/map/ground/details/seen/north.ts";
import { SOUTH } from "../src/map/ground/details/seen/south.ts";
import { WEST } from "../src/map/ground/details/seen/west.ts";
import { baked, seenFirst } from "../src/map/ground/details/shown.ts";
import { cells, onCampus, space, type Door, type Shells } from "../src/map/ground/details/space.ts";
import { fitter, runs, wallsOf } from "../src/map/ground/details/walls.ts";
import { lifted, lineWidth, project, type bakeOsmGround, type OsmGround } from "../src/map/ground/osmGround.ts";
import { segDist, type Seg } from "../src/map/ground/placing.ts";
import type { Terrain } from "../src/map/ground/terrain.ts";
import { baseY, glbMeshes, read, ROOT } from "./groundFit.ts";

const SHEET = read("models/_shared/facade_trim.json") as { tiles: Record<string, { v: number[] }>; swatches: Record<string, { uv: number[] }> };
/** Wall materials without windows, doors or joints that open; a dark tint of them is a shutter or a door, and bare metal too. */
const PLAIN = ["cream_precast", "ribbed_metal", "neutral", "brick_red", "brick_buff", "concrete_board", "stucco", "metal_panel_h", "metal_seam", "concrete", "cream", "brick", "white",
  ...["concrete_grey", "concrete_board", "concrete_ribbed", "precast_cream", "stucco", "aggregate", "sandstone", "cedar", "brick_buff", "brick_brown", "brick_red", "brick_white", "ribbed_silver", "ribbed_dark"].map((m) => `cf_${m}`)];
const TALL = 3.6; // m: a painted face lower than this may be a bank of doors or a shutter
const DARK = 0.2; // linear light under which a tint is dark
const GLASS = /glass|curtain|storefront|ribbon|spandrel/;
/** The material at a place on the trim sheet. */
const nameAt = (u: number, v: number) => Object.entries(SHEET.tiles).find(([, t]) => v >= t.v[0] && v < t.v[1])?.[0]
  ?? Object.entries(SHEET.swatches).reduce((a, b) => (Math.hypot(b[1].uv[0] - u, b[1].uv[1] - v) < Math.hypot(a[1].uv[0] - u, a[1].uv[1] - v) ? b : a))[0];

/** Every exterior, artwork and structure model on campus, in world metres (bridges go over things). */
function shells(): Shells {
  const tri: number[] = [], tile: number[] = [], glass: number[] = [];
  for (const code of readdirSync(ROOT + "models")) {
    if (/^(_|BR_)/.test(code) || !existsSync(`${ROOT}models/${code}/${code}.glb`)) continue;
    const [x, z] = latLonToWorld(...(read(`models/${code}/meta.json`).centroid_latlon as [number, number]));
    if (!onCampus(x, z)) continue;
    const y = baseY(code, x, z), hangs = !/^(ART|STR|STN|SPT)_/.test(code);
    for (const { pos, tris, uv, col, mat } of glbMeshes(`${ROOT}models/${code}/${code}.glb`, true)) for (let i = 0; i < tris.length; i += 3) {
      const t = tris.slice(i, i + 3), mid = (a: number[], n: number, k: number) => t.reduce((s, v) => s + a[n * v + k], 0) / 3;
      tri.push(...t.flatMap((v) => [x + pos[3 * v], y + pos[3 * v + 1], z + pos[3 * v + 2]]));
      // only the trim sheet holds many materials: a place on it says which
      const name = mat === "facade_trim" ? nameAt(mid(uv!, 2, 0) % 1, mid(uv!, 2, 1)) : mat!, light = [0, 1, 2].reduce((s, k) => s + mid(col!, 4, k), 0) / 3;
      const ys = t.map((v) => pos[3 * v + 1]), low = name === "white" && Math.max(...ys) - Math.min(...ys) < TALL;
      tile.push(hangs && light > DARK && !low ? PLAIN.indexOf(name) + 1 : 0);
      glass.push(+GLASS.test(name));
    }
  }
  return { tri: Float32Array.from(tri), tile: Uint8Array.from(tile), glass: Uint8Array.from(glass) };
}

/** The outside doors: the plans' exits and OpenStreetMap's entrances, each put into the wall it is nearest to. One that is not surely at the
 *  ground keeps its place free, and nothing is put up at it (no n). */
function doorsOf(walls: ReturnType<typeof wallsOf>): Door[] {
  const plans = Object.entries(read("data/props.json") as Record<string, { kind: string; x: number; z: number }[]>)
    .flatMap(([floor, ps]) => ps.filter((p) => p.kind === "entrance").map((p) => ({ at: [p.x, p.z] as Point, low: /\/F0?1$/.test(floor), main: false })));
  const osm = (read("data/osm_paths.json").entrances as { at: [number, number]; tags: Record<string, string> }[])
    .map(({ at, tags }) => ({ at: latLonToWorld(...at) as Point, low: !tags.level || tags.level === "0", main: tags.entrance === "main" }));
  const out: Door[] = [];
  for (const { at, low, main } of [...osm, ...plans]) {
    if (!onCampus(...at)) continue;
    let best = 3.5, door: Door = { at };
    for (const { a, b, n } of walls) {
      if (Math.abs((at[0] - a[0]) * n[0] + (at[1] - a[1]) * n[1]) > best) continue;
      const d = segDist(at, [a, b, 0]);
      if (d >= best) continue;
      const s = (at[0] - a[0]) * n[0] + (at[1] - a[1]) * n[1];
      (best = d), (door = { at: [at[0] - s * n[0], at[1] - s * n[1]], n, main });
    }
    const same = out.find((o) => Math.hypot(o.at[0] - door.at[0], o.at[1] - door.at[1]) < 2);
    if (!same) out.push(low ? door : { at: door.at });
    else Object.assign(same, low && !same.n && door, { main: same.main || main });
  }
  return out;
}

/** The details as scenery.bin has them (src/map/ground/details/shown.ts). */
export function details(doc: OsmGround, land: Terrain, { heights, props, trees, treeKinds, stalls, marks }: ReturnType<typeof bakeOsmGround>, built: (x: number, z: number) => boolean, shut: Point[][]) {
  const all = shells(), walls = wallsOf(all, land.y), surface = (x: number, z: number) => footing(heights, x, z);
  const lines = doc.lines.map((l) => ({ ...l, pts: l.line.map(project), half: lineWidth(l) / 2 })).filter((l) => l.pts.some((p) => onCampus(...p)));
  const segs = (ls: typeof lines, more = 0) => ls.flatMap(({ pts, half }) => pts.slice(1).map((b, i): Seg => [pts[i], b, half + more]));
  const stops = marks.stops.flatMap((s): [number, number, number][] => [[s.x, s.z, 3]]);
  const fences = (doc.barriers ?? []).flatMap(({ line }) => line.map(project).slice(1).flatMap((b, i): [number, number, number][] => {
    const a = project(line[i]), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8) || 1;
    return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.5]);
  }));
  const planted = Array.from({ length: trees.length / 4 }, (_, i) => ({ x: trees[4 * i], z: trees[4 * i + 1], h: trees[4 * i + 2], shrub: treeKinds[trees[4 * i + 3]] === "shrub" }));
  const g = space({ y: land.y, surface, roads: [...segs(lines.filter((l) => l.kind === "road")), ...segs(lines.filter((l) => l.kind === "rail"), 3)], paths: segs(lines.filter((l) => l.kind === "path")),
    doors: doorsOf(walls), built, shut, things: [...stops, ...fences, ...planted.map((t): [number, number, number] => [t.x, t.z, t.shrub ? 0.8 : 0.35]),
      ...Object.entries(props).flatMap(([k, v]) => Array.from({ length: v.length / 3 }, (_, i): [number, number, number] => [v[3 * i], v[3 * i + 1], WIDE[k] ?? 0.5]))] }, cells(all, land.y));
  const seen = [...NORTH, ...CENTRE, ...SOUTH, ...WEST];
  for (const { kind, at } of seen) if (!kind.startsWith("roof_")) g.put(...at, 0.4);
  const tops = new Map<string, ReturnType<typeof glbMeshes>>();
  const spots = guess(g, { props, stalls, walls: runs(walls), fits: fitter(all, (x, z) => land.y(x, z) + surface(x, z)),
    trees: planted.filter((t) => !t.shrub).map((t) => [t.x, t.z, t.h]), walks: lines.filter((l) => l.kind === "path" && !l.crossing && l.highway !== "steps" && !lifted(l)),
    top: (kind, u, w) => topAt(tops.get(kind) ?? tops.set(kind, glbMeshes(`${ROOT}models/_props/${kind}.glb`)).get(kind)!, u, w) });
  return baked(seenFirst(seen, spots), surface, (x, z) => { const y = g.roof(x, z); return y === undefined ? y : y - land.y(x, z); });
}
/** m a prop reaches from its middle, where that is not half a metre. */
const WIDE: Record<string, number> = { bike_rack: 2, picnic_table: 1.2, picnic_grey: 1.3, patio_table: 2.6, table_red: 1.2, bench: 1, bench_backless: 1, bench_slab: 1.2, bench_grey: 1.2, bench_grey_long: 2, dumpster: 1.3,
  dumpster_grey: 1.3, rolloff: 3, util_cabinet: 1.1, boat_rack: 3.2, player_shelter: 2.2, bleacher_small: 3, planter_drum: 1.6, boulder: 1, boulder_pale: 1, seat_arch: 3, pay_shelter: 1.5 };

/** The highest point of a model over (x, z) of its own. */
function topAt(meshes: { pos: number[]; tris: number[] }[], x: number, z: number) {
  let top = 0;
  for (const { pos, tris } of meshes) for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pos.slice(3 * tris[i + k], 3 * tris[i + k] + 3)), d = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
  }
  return top;
}
