// Offline: floorplan JSON -> per-building geometry (data/bin/<ID>.bin) and per-floor plan
// primitives (data/floors/<floorId>.json), plus every floor's interior props (data/props.json),
// so phones skip JSON parsing and triangulation.
// Run after build_layout.py: node bake.ts
// .bin is gzipped here, not by the server: hosts do not compress application/octet-stream.
// Unzipped layout: u32 LE header length, header JSON (space-padded to 4 bytes), then the buffers.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import type { BuildingFile, CampusIndex, NavGraph, Prop } from "../schema/floorplan";
import { bakeBuilding, planFilter, type Campus, type LayoutEntry } from "./src/building.ts";
import { quantize, type Batch } from "./src/geometry.ts";
import { bakeOsmGround } from "./src/osmGround.ts";
import { floorProps } from "./src/props.ts";
import { terrain } from "./src/terrain.ts";

const DATA = new URL("../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const write = (f: string, b: string | Uint8Array) => (mkdirSync(dirname(DATA + f), { recursive: true }), writeFileSync(DATA + f, b));

export interface Part {
  name: string;
  mat: "fill" | "line" | "wall" | "shell" | "block";
  /** float count of `pos`; `col` has the same number of bytes */
  len: number;
  /** byte offsets after the header: int16 positions (xyz, or wall segments for wall/shell/block), uint8 rgb colours (linear) */
  pos: number;
  col?: number;
  /** world xyz = o + s * int16 / 32767 (mesh position and scale) */
  o: number[];
  s: number[];
}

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

/** Collects geometry buffers; `parts` adds a batch's buffers, `pack` writes the .bin layout above, gzipped. */
function binWriter() {
  const i16: Int16Array[] = [], u8: number[][] = [];
  const parts = (batch: Batch | null, wallMat: Part["mat"], wallName = "wall") => {
    if (!batch) return [];
    const out: Part[] = [];
    const add = (name: string, mat: Part["mat"], pos: number[], axis: number[], col?: number[]) => {
      if (!pos.length) return;
      const { q, o, s } = quantize(pos, axis);
      out.push({ name, mat, len: pos.length, pos: i16.length, col: col && u8.length, o, s }); // array index, fixed to bytes below
      i16.push(q);
      if (col) u8.push(col);
    };
    add("fill", "fill", batch.fillPos, [0, 1, 2], batch.fillCol);
    add("line", "line", batch.linePos, [0, 1, 2], batch.lineCol);
    add(wallName, wallMat, batch.wallSeg, [0, 2, 0, 2, 1, 1]); // ax, az, bx, bz, y0, y1
    return out;
  };
  const pack = (header: object, all: Part[]) => {
    // array indices -> byte offsets: all int16 buffers first (stays 2-byte aligned), then uint8
    const i16Off: number[] = [], u8Off: number[] = [];
    let o = 0;
    for (const a of i16) i16Off.push(o), (o += a.length * 2);
    for (const a of u8) u8Off.push(o), (o += a.length);
    for (const p of all) {
      p.pos = i16Off[p.pos];
      if (p.col !== undefined) p.col = u8Off[p.col];
    }
    let json = JSON.stringify(header);
    json += " ".repeat((4 - ((4 + Buffer.byteLength(json)) % 4)) % 4);
    const head = Buffer.from(json);
    const out = new Uint8Array(4 + head.length + o);
    const view = new DataView(out.buffer);
    view.setUint32(0, head.length, true);
    out.set(head, 4);
    const body = 4 + head.length;
    i16.forEach((a, i) => new Int16Array(out.buffer, body + i16Off[i], a.length).set(a));
    u8.forEach((a, i) => out.set(a.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)), body + u8Off[i]));
    return gzipSync(out, { level: 9 });
  };
  return { parts, pack };
}

// ground heights: data/terrain.json from scripts/fetch_terrain.py; without it the map stays flat
const land = terrain(existsSync(DATA + "terrain.json") ? read("terrain.json") : null);

/** A plan's ground onto the terrain: main.ts stands it at the building's base, so its own ground stays on the levelled pad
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

let total = 0;
/** Interior props of every floor by floor id, for props.json: main.ts loads them all at startup, so they stay out of the large floor files. */
const allProps: Record<string, Prop[]> = {};
for (const b of entries) {
  const d: BuildingFile = read(b.file);
  const { ground, blocks, floors } = bakeBuilding(d, layout.buildings[b.id], campus);
  const base = land.base(b.id);
  if (base !== undefined) onLand(ground, blocks, base); // no measured base (sites past the grid): no pad, ground stays flat
  const { parts, pack } = binWriter();
  const header = {
    ground: [...parts(ground, "wall"), ...parts(blocks, "block")],
    floors: floors.map(({ plan, shell, ...f }) => ({ ...f, parts: [...parts(plan, "wall"), ...parts(shell, "shell", "shell")] })),
  };
  const gz = pack(header, [...header.ground, ...header.floors.flatMap((f) => f.parts)]);
  write(`bin/${b.id}.bin`, gz);
  total += gz.length;

  // doors and exits come from the graph: run scripts/build_graph.py first
  const graph: NavGraph | null = existsSync(DATA + `graph/${b.id}.json`) ? read(`graph/${b.id}.json`) : null;
  let props = 0;
  for (const floor of d.floors) {
    const keep = planFilter(floor);
    const x = layout.buildings[b.id].floors[floor.id];
    const p = x ? floorProps(floor, x, graph) : [];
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
  const { tiles, trees, cars, marks, props } = bakeOsmGround(read("osm_ground.json"), land);
  const { parts, pack } = binWriter();
  const header = { ground: tiles.flatMap((t) => parts(t, "wall")), trees, cars, marks, props };
  const gz = pack(header, header.ground);
  write("bin/osm.bin", gz);
  console.log("osm", (gz.length / 2 ** 20).toFixed(2), "MB gzipped,", trees.length / 2, "trees,", cars.length / 3, "cars,", marks.stops.length, "stops,", marks.trains.length, "trains,",
    Object.values(props).reduce((n, v) => n + v.length / 3, 0), "props");
} else console.log("no data/osm_ground.json: run python3 scripts/fetch_osm.py ground for the map under the plans");
