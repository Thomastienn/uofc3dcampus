// Offline: floorplan JSON -> per-building geometry (data/bin/<ID>.bin) and per-floor plan
// primitives (data/floors/<floorId>.json), plus every floor's interior props (data/props.json),
// so phones skip JSON parsing and triangulation.
// Run after build_layout.py: node bake/bake.ts
// .bin format: src/bin.ts.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import type { BuildingFile, CampusIndex, NavGraph, Point, Prop } from "../../schema/floorplan";
import { binWriter, type BinFloor, type Part } from "../src/bin.ts";
import { bakeBuilding, planFilter, type Campus, type LayoutEntry } from "../src/campus/building.ts";
import { quantize, type Batch } from "../src/geometry.ts";
import { bakeOsmGround } from "../src/map/osmGround.ts";
import type { Places } from "../src/map/places.ts";
import { campusLife, lifeScene } from "../src/map/streetLife.ts";
import { placeProps } from "../src/interior/placeProps.ts";
import { floorProps } from "../src/interior/props.ts";
import { recProps } from "../src/interior/recProps.ts";
import { roomProps, type Water } from "../src/interior/roomProps.ts";
import { terrain } from "../src/map/terrain.ts";

const DATA = new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const write = (f: string, b: string | Uint8Array) => (mkdirSync(dirname(DATA + f), { recursive: true }), writeFileSync(DATA + f, b));

const index: CampusIndex = read("campus.json");
const layout: { buildings: Record<string, LayoutEntry> } = read("layout.json");
const entries = index.buildings.filter((b) => layout.buildings[b.id]);
const placed = entries.filter((b) => layout.buildings[b.id].status === "placed");
const campus: Campus = {
  placedIds: new Set(placed.flatMap((b) => b.ids)),
  placedBoxes: placed.map((b) => {
    const { center: [x, z], size: [w, h] } = layout.buildings[b.id];
    return [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
  }),
  blockKeys: new Set(),
};

/** A .bin writer (src/bin.ts) for one file; `parts` adds a batch's meshes, `pack` returns the file gzipped. */
function batchWriter() {
  const w = binWriter();
  const parts = (batch: Batch | null, wallMat: Part["mat"], wallName = "wall") => {
    if (!batch) return [];
    const out: Part[] = [];
    const add = (name: string, mat: Part["mat"], pos: number[], axis: number[], col?: number[]) => {
      if (!pos.length) return;
      const { q, o, s } = quantize(pos, axis);
      out.push(w.add(name, mat, q, o, s, col));
    };
    add("fill", "fill", batch.fillPos, [0, 1, 2], batch.fillCol);
    add("line", "line", batch.linePos, [0, 1, 2], batch.lineCol);
    add(wallName, wallMat, batch.wallSeg, [0, 2, 0, 2, 1, 1]); // ax, az, bx, bz, y0, y1
    return out;
  };
  return { parts, pack: (header: object) => gzipSync(w.pack(header), { level: 9 }) };
}

// ground heights: data/terrain.json from scripts/fetch_terrain.py; without it the map stays flat
const land = terrain(existsSync(DATA + "terrain.json") ? read("terrain.json") : null);

/** A plan's ground onto the terrain: campus/load.ts stands it at the building's base, so its own ground stays on the levelled pad
 *  (the map draws beyond it) and neighbour blocks move by the ground under them. */
function onLand(ground: Batch | null, blocks: Batch | null, base: number) {
  if (land.flat) return;
  if (ground) land.onPad(ground, base);
  if (!blocks) return;
  const up = (x: number, z: number) => land.y(x, z) - base;
  // shortcut: a wall moves by the ground at its middle, a roof corner by the ground under it; they part by the slope over half a wall
  const w = blocks.wallSeg;
  for (let i = 0; i < w.length; i += 6) {
    const d = up((w[i] + w[i + 2]) / 2, (w[i + 1] + w[i + 3]) / 2);
    w[i + 4] += Math.min(d, up(w[i], w[i + 1]), up(w[i + 2], w[i + 3])), w[i + 5] += d; // foot down to the lower end
  }
  for (let i = 0; i < blocks.fillPos.length; i += 3) blocks.fillPos[i + 1] += up(blocks.fillPos[i], blocks.fillPos[i + 2]);
}

// food, shop, gym and service points, fitted out indoors and (vending) outdoors: data/places.json from scripts/fetch_places.py
const places = existsSync(DATA + "places.json") ? (read("places.json") as Places).places : [];
// bottle refill stations: data/amenities.json from scripts/fetch_amenities.py
const water: Water[] = existsSync(DATA + "amenities.json") ? read("amenities.json").water : [];

let total = 0;
/** Interior props of every floor by floor id, for props.json: interior/propMeshes.ts loads them all at startup, so they stay out of the large floor files. */
const allProps: Record<string, Prop[]> = {};
/** Where the plans meet the outdoor walkways: doors street life keeps clear of. */
const exits: Point[] = [];
for (const b of entries) {
  const d: BuildingFile = read(b.file);
  const { ground, blocks, floors } = bakeBuilding(d, layout.buildings[b.id], campus);
  const base = land.base(b.id);
  if (base !== undefined) onLand(ground, blocks, base); // no measured base (sites past the grid): no pad, ground stays flat
  const { parts, pack } = batchWriter();
  const header: { ground: Part[]; floors: BinFloor[] } = {
    ground: [...parts(ground, "wall"), ...parts(blocks, "block")],
    floors: floors.map(({ plan, shell, ...f }) => ({ ...f, parts: [...parts(plan, "wall"), ...parts(shell, "shell", "shell")] })),
  };
  const gz = pack(header);
  write(`bin/${b.id}.bin`, gz);
  total += gz.length;

  // doors and exits come from the graph: run scripts/build_graph.py first
  const graph: NavGraph | null = existsSync(DATA + `graph/${b.id}.json`) ? read(`graph/${b.id}.json`) : null;
  exits.push(...(graph?.nodes.filter((n) => n.kind === "exit").map((n) => n.point) ?? []));
  let props = 0;
  for (const floor of d.floors) {
    const keep = planFilter(floor);
    const x = layout.buildings[b.id].floors[floor.id];
    const p = x ? [...floorProps(floor, x, graph), ...placeProps(floor, x, graph, places), ...recProps(floor, x, graph)] : [];
    if (x) p.push(...roomProps(floor, x, graph, places, water, p));
    props += p.length;
    if (p.length) allProps[floor.id] = p;
    write(`floors/${floor.id}.json`, JSON.stringify({ primitives: floor.primitives.filter(keep), clips: floor.clips }));
  }
  console.log(b.id, (gz.length / 2 ** 20).toFixed(2), "MB gzipped,", props, "props");
}
console.log("total", (total / 2 ** 20).toFixed(1), "MB gzipped in", entries.length, "buildings");
const propsJson = JSON.stringify(allProps);
write("props.json", propsJson);
console.log("props.json", (propsJson.length / 2 ** 20).toFixed(2), "MB,", (gzipSync(propsJson).length / 2 ** 20).toFixed(2), "MB gzipped");

// OpenStreetMap ground under the plans: data/osm_ground.json from scripts/fetch_osm.py ground
if (existsSync(DATA + "osm_ground.json")) {
  const doc = read("osm_ground.json");
  const { tiles, trees, cars, marks, props } = bakeOsmGround(doc, land);
  // decorative street life (src/map/streetLife.ts): data/osm_life.json from scripts/fetch_life.py
  if (existsSync(DATA + "osm_life.json")) {
    const entrances = existsSync(DATA + "osm_paths.json") ? read("osm_paths.json").entrances : [];
    // vending places with no floor are drawn only if their spot turns out to be outdoors
    const vending = places
      .filter((p) => p.kind === "vending" && !p.floorId && p.precision === "point").map((p): Point => [p.x, p.z]);
    const life = campusLife(lifeScene(doc, read("osm_life.json"), props, entrances, exits, vending));
    Object.assign(props, life);
    console.log("street life:", Object.entries(life).map(([k, v]) => `${v.length / 3} ${k}`).join(", "));
  } else console.log("no data/osm_life.json: run python3 scripts/fetch_life.py for street life");
  const { parts, pack } = batchWriter();
  const gz = pack({ ground: tiles.flatMap((t) => parts(t, "wall")), trees, cars, marks, props });
  write("bin/osm.bin", gz);
  console.log("osm", (gz.length / 2 ** 20).toFixed(2), "MB gzipped,", trees.length / 2, "trees,", cars.length / 3, "cars,", marks.stops.length, "stops,", marks.trains.length, "trains,",
    Object.values(props).reduce((n, v) => n + v.length / 3, 0), "props");
} else console.log("no data/osm_ground.json: run python3 scripts/fetch_osm.py ground for the map under the plans");
