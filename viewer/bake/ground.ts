// Offline: the OpenStreetMap ground under the plans. The map itself, all that Very low shows: data/bin/ground.bin (the main campus),
// ground_far.bin (the rest), mouths.bin (the paths' ends over the asphalt, which High's kerbs take away: src/map/ground/kerb/), paint.bin (road
// and car park paint), upright.bin (hedges, walls, fences) and stops.bin (the bus stops in plain colours); walks.bin (the paths Explore can start on, src/explore/spawn.ts); what stands and moves on it: data/bin/scenery.bin; the surface
// one walks on: data/bin/footing.bin; and data/marks.json. Formats: src/map/ground/fills/code.ts, scenery.bin has a header only (src/bin.ts).
// Reads data/osm_ground.json (scripts/fetch_osm.py ground), trees.json (LiDAR), osm_bus.json (fetch_osm.py bus), lamps.json (street
// lights OSM lacks, fetch_lamps.py), osm.json, osm_all.json, worksites_manual.json, amenities.json, terrain.json
// and what details.ts reads (props.json, so after bake.ts). Run: node bake/ground.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { binWriter } from "../src/bin.ts";
import { latLonToWorld, worldToLatLon } from "../src/campus/model.ts";
import { inside } from "../src/geometry.ts";
import { gridOf, gridReader } from "../src/map/works/built.ts";
import { moverLines } from "../src/life/movers/lines.ts";
import { encode } from "../src/map/ground/fills/code.ts";
import { GRID, laid, SIGN, squares, THIN } from "../src/map/ground/fills/shapes.ts";
import { paved, splitter } from "../src/map/ground/kerb/paved.ts";
import { BED_SHRUBS } from "../src/map/ground/patches/beds.ts";
import { SEEN, SEEN_FURNITURE } from "../src/map/ground/details/seen.ts";
import { FELLED, patched } from "../src/map/ground/patches/patch.ts";
import { BUS_LOOP, COURT_SLAB, STOP_MODELS } from "../src/map/ground/outdoor.ts";
import { railway } from "../src/map/ground/rail/line.ts";
import { snowBanks } from "../src/map/ground/snowbanks.ts";
import { bakeOsmGround, MAP_KINDS, project, sitesNow, withSites, type Marks, type OsmGround, type Site } from "../src/map/ground/osmGround.ts";
import { terrain, type Terrain } from "../src/map/ground/terrain.ts";
import { details } from "./details.ts";
import { glbMeshes } from "./groundFit.ts";

const NEAR = 750; // m from the origin to a square's middle: the main campus, which the first view shows
const DATA = new URL("../../data/", import.meta.url).pathname, ROOT = new URL("../../models/", import.meta.url).pathname;
/** An outline to 0.1 m, its last point the first. */
const ringOf = (r: number[][]) => [...r, r[0]].map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as [number, number]);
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
  const osm = patched(read("osm_ground.json")), all: { at?: number[]; line?: number[][]; tags?: Record<string, string> }[] = existsSync(DATA + "osm_all.json") ? read("osm_all.json").elements : [];
  const sites = sitesNow(read("worksites_manual.json").sites as Site[], read("amenities.json").closed);
  const doc = withSites({ ...osm, areas: [...osm.areas, COURT_SLAB, BUS_LOOP], props: [...(osm.props ?? []), ...(existsSync(DATA + "lamps.json") ? read("lamps.json").lamps : []), ...SEEN_FURNITURE],
    homes: Object.values(read("osm.json").buildings as Record<string, { ring: number[][] }>).map((b) => b.ring),
    lidar: existsSync(DATA + "trees.json") ? read("trees.json").trees : [],
    shrubs: existsSync(DATA + "shrubs.json") ? read("shrubs.json").shrubs : [], planted: BED_SHRUBS,
    spaces: all.filter((e) => e.line && e.tags?.parking_space === "disabled").map((e) => ({ ring: e.line!, n: Number(e.tags!.capacity) || 1 })) }, [...sites, FELLED]);
  // no car parks where a container, a trailer or a covered heap stands
  doc.cleared!.push(...SEEN.filter((s) => /^(container|trailer|cover_(green|red))/.test(s.kind)).map(({ at: [x, z] }) => [[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]].map(([a, b]) => worldToLatLon(x + a, z + b))));
  const map = bakeOsmGround(doc, land, splitter(paved(doc))), { fills, mouths, paint, upright, heights, trees, treeKinds, cars, marks, props, propY } = map;
  const far = (s: { x: number; z: number }) => Math.hypot(s.x, s.z);
  const sq = [...squares(fills, land).values()].sort((a, b) => far(a) - far(b));
  const signals = all.filter((e) => e.at && e.tags?.highway === "traffic_signals").map((e) => e.at!);
  const movers = moverLines(doc, existsSync(DATA + "osm_bus.json") ? read("osm_bus.json").routes : [], signals, cars);
  // for the sites the app draws on closed areas (src/map/works/): the bare earth it has here already, and where buildings stand: OSM's but for
  // those gone from that earth, and every exterior model's
  const bare = sites.flatMap((s) => s.earth.map((r) => ringOf(r.map(project))));
  const outlines = all.filter((e) => e.line && e.tags?.building).map((e) => ringOf(e.line!.map(project))).filter((r) => !bare.some((b) => inside(r[0], b)));
  const models = readdirSync(ROOT).filter((c) => !c.startsWith("_") && !/^(BR|ART)_/.test(c) && existsSync(`${ROOT}${c}/${c}_lo.glb`)).flatMap((c) => {
    const [x, z] = latLonToWorld(...(JSON.parse(readFileSync(`${ROOT}${c}/meta.json`, "utf8")).centroid_latlon as [number, number]));
    return glbMeshes(`${ROOT}${c}/${c}_lo.glb`).flatMap(({ pos, tris }) => tris.flatMap((_, i) => (i % 3 ? [] : [[0, 1, 2].flatMap((k) => [x + pos[3 * tris[i + k]], z + pos[3 * tris[i + k] + 2]])])));
  });
  const works = { bare, built: gridOf(outlines, models) };
  // the aerial shows the yards and squares added from it with all that stands there: nothing is guessed in them
  const seen = patched<Pick<OsmGround, "areas" | "lines">>({ areas: [], lines: [] }).areas.filter((a) => a.kind === "road" || a.kind === "plaza").map((a) => ringOf(a.rings[0].map(project)));
  const small = details(doc, land, map, gridReader(works.built), [...bare, ...seen, ...(read("amenities.json").closed as { ring: [number, number][] }[]).map((a) => a.ring)]);
  const sizes = [
    zipped("walks", binWriter().pack({ paths: movers.paths ?? [] })),
    zipped("ground", encode(sq.filter((s) => far(s) < NEAR), GRID, false)),
    zipped("ground_far", encode(sq.filter((s) => far(s) >= NEAR), GRID, false)),
    zipped("mouths", encode([...squares(mouths, land).values()], GRID, false)),
    zipped("paint", encode([...laid(paint, land, false).values()], THIN, false)),
    zipped("upright", encode([...laid(upright, land, true).values()], THIN, true)),
    zipped("stops", encode([...laid(plainStops(marks.stops, land), land, true, SIGN).values()], SIGN, true)),
    zipped("scenery", binWriter().pack({ trees, treeKinds, cars, marks, props, propY, ...small, movers, banks: snowBanks(doc), rail: railway(doc, land), works })),
    zipped("footing", Buffer.concat([binWriter().pack({ format: "footing" }), heights])),
  ];
  // the stops, stations and car parks again, small: search and their tags must not wait for the map (map/places/sources.ts)
  writeFileSync(DATA + "marks.json", JSON.stringify({ stops: marks.stops, stations: marks.stations, lots: marks.lots }));
  console.log(sizes.join(", "), "gzipped;", sq.reduce((n, s) => n + s.over.length, 0), "corners,", sq.reduce((n, s) => n + s.pieces.reduce((m, p) => m + p.length - 2, 0), 0), "triangles;",
    trees.length / 4, "trees,", cars.length / 3, "cars,", marks.stops.length, "stops,", marks.trains.length, "trains,", Object.values(props).reduce((n, v) => n + v.length / 3, 0), "props,", Object.values(small.details).reduce((n, v) => n + v.length / 3, 0), "details");
} else console.log("no data/osm_ground.json: run python3 scripts/fetch_osm.py ground for the map under the plans");
