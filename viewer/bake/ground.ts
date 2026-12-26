// Offline: the OpenStreetMap ground under the plans. The map itself, all that Very low shows: data/bin/ground.bin (the main campus),
// ground_far.bin (the rest), mouths.bin (the paths' ends over the asphalt, which High's kerbs take away: src/map/ground/kerb/), paint.bin (road
// and car park paint), upright.bin (hedges, walls, fences) and stops.bin (the bus stops in plain colours); walks.bin (the paths Explore can start on, src/explore/spawn.ts); what stands and moves on it: data/bin/scenery.bin; the surface
// one walks on: data/bin/footing.bin; and data/marks.json. Formats: src/map/ground/fills/code.ts, scenery.bin has a header only (src/bin.ts).
// Reads data/osm_ground.json (scripts/fetch_osm.py ground), trees.json (LiDAR), osm_bus.json (fetch_osm.py bus), lamps.json (street
// lights OSM lacks, fetch_lamps.py), osm.json, osm_all.json, worksites_manual.json and terrain.json. Run: node bake/ground.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { binWriter } from "../src/bin.ts";
import { moverLines } from "../src/life/movers/lines.ts";
import { encode } from "../src/map/ground/fills/code.ts";
import { GRID, laid, SIGN, squares, THIN } from "../src/map/ground/fills/shapes.ts";
import { paved, splitter } from "../src/map/ground/kerb/paved.ts";
import { BUS_LOOP, STOP_MODELS } from "../src/map/ground/outdoor.ts";
import { railway } from "../src/map/ground/rail/line.ts";
import { snowBanks } from "../src/map/ground/snowbanks.ts";
import { bakeOsmGround, MAP_KINDS, withSites, type Marks } from "../src/map/ground/osmGround.ts";
import { terrain, type Terrain } from "../src/map/ground/terrain.ts";
import { glbMeshes } from "./groundFit.ts";

const NEAR = 750; // m from the origin to a square's middle: the main campus, which the first view shows
const DATA = new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const zipped = (f: string, b: Uint8Array) => {
  const gz = gzipSync(b, { level: 9 });
  writeFileSync(`${DATA}bin/${f}.bin`, gz);
  return `${f} ${(gz.length / 1024).toFixed(0)} KB`;
};

/** The bus stops as coloured shapes: the lowest tier of their models, matte white as Very low's buildings are (campus/modelLook.ts). stopSigns.ts writes on them. */
function plainStops(stops: Marks["stops"], land: Terrain) {
  const out = { fillPos: [] as number[], fillCol: [] as number[] };
  for (const [kind, on] of Object.entries(STOP_MODELS)) {
    const pos = glbMeshes(new URL(`../../models/_props/${kind}_lo.glb`, import.meta.url).pathname).flatMap((m) => m.tris.flatMap((v) => m.pos.slice(3 * v, 3 * v + 3)));
    for (const s of stops.filter(on)) for (let k = 0; k < pos.length; k += 3) {
      const c = Math.cos(s.turn), n = Math.sin(s.turn);
      out.fillPos.push(s.x + pos[k] * c + pos[k + 2] * n, land.y(s.x, s.z) + (s.y ?? MAP_KINDS.path.y) + pos[k + 1], s.z - pos[k] * n + pos[k + 2] * c), out.fillCol.push(1, 1, 1);
    }
  }
  return out;
}

if (existsSync(DATA + "osm_ground.json")) {
  mkdirSync(DATA + "bin", { recursive: true });
  const land = terrain(existsSync(DATA + "terrain.json") ? read("terrain.json") : null);
  const osm = read("osm_ground.json"), all: { at?: number[]; line?: number[][]; tags?: Record<string, string> }[] = existsSync(DATA + "osm_all.json") ? read("osm_all.json").elements : [];
  const doc = withSites({ ...osm, areas: [...osm.areas, BUS_LOOP], props: [...(osm.props ?? []), ...(existsSync(DATA + "lamps.json") ? read("lamps.json").lamps : [])],
    homes: Object.values(read("osm.json").buildings as Record<string, { ring: number[][] }>).map((b) => b.ring),
    lidar: existsSync(DATA + "trees.json") ? read("trees.json").trees : [],
    spaces: all.filter((e) => e.line && e.tags?.parking_space === "disabled").map((e) => ({ ring: e.line!, n: Number(e.tags!.capacity) || 1 })) }, read("worksites_manual.json").sites);
  const { fills, mouths, paint, upright, heights, trees, treeKinds, cars, marks, props, propY } = bakeOsmGround(doc, land, splitter(paved(doc)));
  const far = (s: { x: number; z: number }) => Math.hypot(s.x, s.z);
  const sq = [...squares(fills, land).values()].sort((a, b) => far(a) - far(b));
  const signals = all.filter((e) => e.at && e.tags?.highway === "traffic_signals").map((e) => e.at!);
  const movers = moverLines(doc, existsSync(DATA + "osm_bus.json") ? read("osm_bus.json").routes : [], signals, cars);
  const sizes = [
    zipped("walks", binWriter().pack({ paths: movers.paths ?? [] })),
    zipped("ground", encode(sq.filter((s) => far(s) < NEAR), GRID, false)),
    zipped("ground_far", encode(sq.filter((s) => far(s) >= NEAR), GRID, false)),
    zipped("mouths", encode([...squares(mouths, land).values()], GRID, false)),
    zipped("paint", encode([...laid(paint, land, false).values()], THIN, false)),
    zipped("upright", encode([...laid(upright, land, true).values()], THIN, true)),
    zipped("stops", encode([...laid(plainStops(marks.stops, land), land, true, SIGN).values()], SIGN, true)),
    zipped("scenery", binWriter().pack({ trees, treeKinds, cars, marks, props, propY, movers, banks: snowBanks(doc), rail: railway(doc, land) })),
    zipped("footing", Buffer.concat([binWriter().pack({ format: "footing" }), heights])),
  ];
  // the stops, stations and car parks again, small: search and their tags must not wait for the map (map/places/sources.ts)
  writeFileSync(DATA + "marks.json", JSON.stringify({ stops: marks.stops, stations: marks.stations, lots: marks.lots }));
  console.log(sizes.join(", "), "gzipped;", sq.reduce((n, s) => n + s.over.length, 0), "corners,", sq.reduce((n, s) => n + s.pieces.reduce((m, p) => m + p.length - 2, 0), 0), "triangles;",
    trees.length / 4, "trees,", cars.length / 3, "cars,", marks.stops.length, "stops,", marks.trains.length, "trains,", Object.values(props).reduce((n, v) => n + v.length / 3, 0), "props");
} else console.log("no data/osm_ground.json: run python3 scripts/fetch_osm.py ground for the map under the plans");
