// Offline: floorplan JSON -> per-building geometry (data/bin/<ID>.bin, <ID>.floors.bin) and the plan
// primitives of the scanned floors (data/floors/<floorId>.json), plus every floor's interior props (data/props.json),
// so phones skip JSON parsing and triangulation.
// Run after build_layout.py: node bake/bake.ts [--strict] [ID ...] (--strict: fail if data/graph/ is stale, else warn;
// IDs: only those buildings' geometry and props over an earlier full bake, seconds instead of minutes)
// .bin format: src/bin.ts.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import type { BuildingFile, CampusIndex, NavGraph, Prop } from "../../schema/floorplan";
import { binWriter, type BinFloor, type FloorParts, type Part } from "../src/bin.ts";
import { bakeBuilding, planFilter, type Campus, type LayoutEntry } from "../src/campus/building.ts";
import { quantize, type Batch } from "../src/geometry.ts";
import { findDoors } from "../src/explore/doors.ts";
import type { Places } from "../src/map/places/places.ts";
import { authoredProps, checkInteriors, type Bounds, type InteriorFile } from "../src/interior/authored.ts";
import { placeProps } from "../src/interior/placeProps.ts";
import { floorProps } from "../src/interior/planProps/props.ts";
import { MAIN, MAIN_SPACE, WEST, WEST_SPACE } from "../src/explore/dressing/taylorStairs.ts";
import { STAIR, STAIR_SPACE } from "../src/explore/hall/plan.ts";
import { stairWells } from "../src/interior/planProps/wells.ts";
import { roomProps, type Water } from "../src/interior/roomProps.ts";
import type { RoomUse } from "../src/interior/roomUse/recipes.ts";
import { hallSeats } from "../src/interior/roomUse/hallSeats.ts";
import { studyFurniture } from "../src/interior/roomUse/study.ts";
import { roomLooks, type Look, type RoomLook } from "../src/interior/roomUse/looks.ts";
import { roomUseProps } from "../src/interior/roomUse/roomUse.ts";
import { terrain } from "../src/map/ground/terrain.ts";
import { latLonToWorld } from "../src/campus/model.ts";
import { inside as within } from "../src/geometry.ts";
import { drawn } from "../src/route/graphs.ts";
import { lifts } from "../src/map/places/lifts.ts";
import { BUILDINGS, matchBookable, type Manual } from "../src/booking/match.ts";
import { interiorInfos } from "./interiorModels.ts";
import { findWays, partyWalls, plans, sloped } from "./linkPlans.ts";
import { scanWalls } from "./scanWalls.ts";

const DATA = new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const write = (f: string, b: string | Uint8Array) => (mkdirSync(dirname(DATA + f), { recursive: true }), writeFileSync(DATA + f, b));

const index: CampusIndex = read("campus.json");
const layout: { buildings: Record<string, LayoutEntry> } = read("layout.json");
const entries = index.buildings.filter((b) => layout.buildings[b.id]);
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const placed = entries.filter((b) => layout.buildings[b.id].status === "placed");

// data/graph/ is gitignored and slow to build (2-3 min), so bake only checks it: build_graph.py --check names the inputs whose
// content changed since the last build. Dev warns (rebuild if the change can move nodes); --strict (npm run build) fails
if (!only.length) try {
  execFileSync("python3", [new URL("../../scripts/build_graph.py", import.meta.url).pathname, "--check"], { stdio: "inherit" });
} catch (e) {
  if (process.argv.includes("--strict")) throw e;
  console.warn("WARNING: baking with a nav graph built from older inputs (see above)");
}
const today: [number, number][][] = (read("osm_all.json").elements as { line?: number[][]; tags?: Record<string, string> }[]).flatMap((e) =>
  (e.line && e.tags?.building ? [e.line.map(([lat, lon]) => latLonToWorld(lat, lon))] : []));
const campus: Campus = {
  placedIds: new Set(placed.flatMap((b) => b.ids)),
  placedBoxes: placed.map((b) => {
    const { center: [x, z], size: [w, h] } = layout.buildings[b.id];
    return [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
  }),
  blockKeys: new Set(),
  // a building of today's OpenStreetMap; far from the main campus, which the file need not cover, the plan is believed
  stands: (x, z) => Math.hypot(x, z) > 900 || today.some((r) => within([x, z], r)),
};

/** A .bin writer (src/bin.ts) for one file; `parts` adds a batch's meshes, `pack` returns the file gzipped. */
function batchWriter() {
  const w = binWriter();
  const parts = (batch: Batch | null, wallMat: Part["mat"], wallName = "wall", fillMat: Part["mat"] = "fill") => {
    if (!batch) return [];
    const out: Part[] = [];
    const add = (name: string, mat: Part["mat"], pos: number[], axis: number[], col?: number[]) => {
      if (!pos.length) return;
      const { q, o, s } = quantize(pos, axis);
      out.push(w.add(name, mat, q, o, s, col));
    };
    add("fill", fillMat, batch.fillPos, [0, 1, 2], batch.fillCol);
    add("line", "line", batch.linePos, [0, 1, 2], batch.lineCol);
    add(wallName, wallMat, batch.wallSeg, [0, 2, 0, 2, 1, 1]); // ax, az, bx, bz, y0, y1
    return out;
  };
  return { parts, pack: (header: object) => gzipSync(w.pack(header), { level: 9 }) };
}

// ground heights: data/terrain.json from scripts/fetch_terrain.py; without it the map stays flat
const land = terrain(existsSync(DATA + "terrain.json") ? read("terrain.json") : null);

/** A plan's neighbour blocks onto the terrain: campus/load.ts stands them at the building's base, so each moves by the ground under it. */
function onLand(blocks: Batch | null, base: number) {
  if (land.flat || !blocks) return;
  const up = (x: number, z: number) => land.y(x, z) - base;
  // shortcut: a wall moves by the ground at its middle, a roof corner by the ground under it; they part by the slope over half a wall
  const w = blocks.wallSeg;
  for (let i = 0; i < w.length; i += 6) {
    const d = up((w[i] + w[i + 2]) / 2, (w[i + 1] + w[i + 3]) / 2);
    w[i + 4] += Math.min(d, up(w[i], w[i + 1]), up(w[i + 2], w[i + 3])), w[i + 5] += d; // foot down to the lower end
  }
  for (let i = 0; i < blocks.fillPos.length; i += 3) blocks.fillPos[i + 1] += up(blocks.fillPos[i], blocks.fillPos[i + 2]);
}

// food, shop, gym and service points: data/places.json from scripts/fetch_places.py
const places = existsSync(DATA + "places.json") ? (read("places.json") as Places).places : [];
// their interiors, authored from references (local/redo/INDOOR_AUTHORING.md): data/interiors/<area>.json
const interiors: Record<string, InteriorFile> = Object.fromEntries(readdirSync(DATA + "interiors").filter((f) => f.endsWith(".json")).map((f) => [f, read(`interiors/${f}`)]));
const placeById = new Map(places.map((p) => [p.id, p]));
const models = new Map<string, Bounds>([...interiorInfos()].map(([n, i]) => [n, i]));
models.set("paint", { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] }); // propMeshes.ts' 1 m box
const bad = checkInteriors(interiors, placeById, models);
if (bad.length) throw new Error(`data/interiors:\n${bad.join("\n")}`);
const authored = Object.values(interiors).flatMap((f) => f.places);
// bottle refill stations: data/amenities.json from scripts/fetch_amenities.py
const water: Water[] = existsSync(DATA + "amenities.json") ? read("amenities.json").water : [];
// Match library workrooms before placing furniture. The public data can inform layouts
// when no Astra record is available, without publishing estimated room facts.
const manual: Manual = read("bookable_manual.json");
const libBuildings = new Map([...Object.values(BUILDINGS).flat(), ...Object.values(manual.rooms).map((r) => r.building)].filter((id) => layout.buildings[id])
  .map((id) => [id, { d: read(entries.find((b) => b.id === id)!.file) as BuildingFile, floors: layout.buildings[id].floors }]));
const bookable = matchBookable(read("bookable.json"), manual, libBuildings);
const study = studyFurniture(places, bookable);
// room uses (Astra room types, capacities, Classroom Search Tool desk types): local-only, from scripts/astra_rooms.py
const USES = new URL("../../local/astra/rooms.json", import.meta.url).pathname;
const roomUses: Record<string, RoomUse> = existsSync(USES) ? JSON.parse(readFileSync(USES, "utf8")) : {};
const furnished: Record<string, number> = {}, missing = new Map<string, number>();
// Classroom Search Tool pages (local/refs/rooms/gar/rooms.json, scraped by its scrape.py): every field but photos, for room_facts.json
const GAR = new URL("../../local/refs/rooms/gar/rooms.json", import.meta.url).pathname;
const gar = new Map<string, Record<string, unknown>>(existsSync(GAR)
  ? JSON.parse(readFileSync(GAR, "utf8")).map(({ photos, ...g }: Record<string, unknown>) => [String(g.room).toUpperCase(), g])
  : []);
/** Facts by "<building id> <LABEL>" for the rooms our plans hold, for room_facts.json: shown on a room's panel. */
const roomFacts: Record<string, { type?: string; cap?: number; classroom?: Record<string, unknown> }> = {};
let useProps = 0;

let total = 0;
/** Interior props of every floor by floor id, for props.json: interior/propMeshes.ts loads them all at startup, so they stay out of the large floor files. */
/** Stairs a hall draws by hand, by the space they climb from: in the place of the plan's own reading, so the map, routes and Explore show one stair. */
const HAND_DRAWN = [[STAIR_SPACE, STAIR], [MAIN_SPACE, MAIN], [WEST_SPACE, WEST]] as const;
const allProps: Record<string, Prop[]> = {};
/** Ramps their plan numbers as stairs: drawn and named as the halls the graph takes them for. */
const ramps = new Set((read("graph_manual.json").kinds as { space: string; kind: string }[]).flatMap((k) => (k.kind === "corridor" ? [k.space] : [])));
/** Rooms as photos show them, by floor id and label (data/looks.json), for the floors walked in Explore. */
const allLooks: Record<string, Record<string, RoomLook>> = {};
if (only.length) Object.assign(allProps, read("props.json")), existsSync(DATA + "looks.json") && Object.assign(allLooks, read("looks.json"));
for (const b of only.length ? entries.filter((e) => only.includes(e.id)) : entries) {
  const d: BuildingFile = read(b.file);
  for (const s of d.floors.flatMap((f) => f.spaces)) if (s.kind === "stair" && ramps.has(s.id)) s.kind = "corridor";
  const { blocks, floors } = bakeBuilding(d, layout.buildings[b.id], campus);
  // doors and stairs come from the graph (rebuilt above when stale)
  const graph: NavGraph | null = existsSync(DATA + `graph/${b.id}.json`) ? drawn(read(`graph/${b.id}.json`)) : null;
  const elevators = graph && lifts(graph);
  for (const f of floors) if (elevators?.has(f.id)) f.lifts = elevators.get(f.id);
  const wells = graph ? stairWells(d.floors, layout.buildings[b.id].floors, graph) : undefined;
  for (const [space, stair] of HAND_DRAWN) if (wells?.has(space)) wells.set(space, [stair]);
  for (const f of floors) if (d.floors.find((p) => p.id === f.id)?.spaces.some((s) => wells?.get(s.id)?.some((p) => p.guess))) f.guessedStairs = true;
  for (const [label] of floors.flatMap((f) => f.rooms)) {
    const key = `${b.id} ${label.toUpperCase()}`, u = roomUses[key], g = gar.get(key);
    if (u || g) roomFacts[key] = { ...(u?.use && { type: u.use }), ...(u?.cap && { cap: u.cap }), ...(g && { classroom: g }) };
  }
  const base = land.base(b.id);
  if (base !== undefined) onLand(blocks, base); // no measured base (sites past the grid): blocks stay flat
  // two files: the ground pad and the floors' facts (rooms, heights) load with the campus; the floors' geometry (most of the
  // bytes) only when the building opens, as its exterior model hides it until then (campus/load.ts)
  const { parts, pack } = batchWriter(), inside = batchWriter();
  const header: { ground: Part[]; floors: BinFloor[] } = {
    ground: parts(blocks, "block"),
    floors: floors.map(({ plan, shell, cut, areas, ...f }) => f),
  };
  const floorParts: FloorParts = { floors: floors.map(({ plan, shell, cut, areas }) => ({ areas, parts: [
    ...inside.parts(plan, "wall"), ...inside.parts(shell, "shell", "shell"),
    ...cut ? [...inside.parts(cut.fill, "wall"), ...(["room", "hall", "wet"] as const).flatMap((k) => inside.parts(cut[k], "wall", "wall", k)),
      ...inside.parts(cut.top, "wall", "wall", "top").map((p) => Object.assign(p, { name: "top" })), ...inside.parts(cut.rim, "wall", "rim")] : [],
  ] })) };
  const gz = pack(header), gzFloors = inside.pack(floorParts);
  write(`bin/${b.id}.bin`, gz);
  write(`bin/${b.id}.floors.bin`, gzFloors);
  total += gz.length + gzFloors.length;

  let props = 0;
  const looks: Record<string, Look> = existsSync(`${DATA}interiors/looks/${b.id}.json`) ? read(`interiors/looks/${b.id}.json`) : {};
  for (const floor of d.floors) {
    const keep = planFilter(floor);
    const x = layout.buildings[b.id].floors[floor.id];
    const own = x ? authoredProps(floor, x, authored, placeById, models) : { props: [], warnings: [] };
    for (const w of own.warnings) console.warn(`WARNING data/interiors ${w}`);
    const p = x ? [...floorProps(floor, x, graph, x.y === 0, wells).filter((q) => !(q.kind === "ramp" || q.kind === "steps" && q.treads === 1) || !sloped(floor.id, q.x, q.z)), ...placeProps(floor, x, graph, places), ...own.props] : [];
    if (x) p.push(...roomProps(floor, x, graph, water, p));
    if (x) {
      const u = roomUseProps(floor, x, graph, (label) => {
        const r = roomUses[`${b.id} ${label.toUpperCase()}`] ?? study(floor.id, label);
        return r && { ...r, building: b.id, look: looks[label.toUpperCase()] };
      }, p);
      for (const k of u.uses) furnished[k] = (furnished[k] ?? 0) + 1;
      // a glb not built yet would fail the viewer's whole prop load: leave its props out until it is
      for (const q of u.props) {
        if (q.kind === "item" && !models.has(q.model)) missing.set(q.model, (missing.get(q.model) ?? 0) + 1);
        else p.push(q), useProps++;
      }
      p.push(...hallSeats(floor, x, graph, places, p));
    }
    const seen = x && roomLooks(floor, x, graph, looks, p);
    if (seen && Object.keys(seen.rooms).length) allLooks[floor.id] = seen.rooms;
    else delete allLooks[floor.id];
    props += p.length;
    if (p.length) allProps[floor.id] = seen?.props ?? p;
    else delete allProps[floor.id];
    // the app draws a scan from its primitives (campus/plan/plans.ts), the other plans from the shapes above; an older bake wrote all
    if (floors.find((f) => f.id === floor.id)?.raster) write(`floors/${floor.id}.json`, JSON.stringify({ primitives: floor.primitives.filter(keep), clips: floor.clips }));
    else rmSync(`${DATA}floors/${floor.id}.json`, { force: true });
  }
  console.log(b.id, (gz.length / 2 ** 20).toFixed(2), "+", (gzFloors.length / 2 ** 20).toFixed(2), "MB gzipped (campus + floors),", props, "props");
}
console.log("total", (total / 2 ** 20).toFixed(1), "MB gzipped in", entries.length, "buildings");
console.log("rooms furnished by use:", furnished, useProps, "props");
if (missing.size) console.warn("WARNING room-use props left out, no glb in models/_interior yet:", Object.fromEntries(missing));
if (only.length) {
  write("props.json", JSON.stringify(allProps));
  write("looks.json", JSON.stringify(allLooks));
  process.exit();
}
// written even when empty, so the viewer and its offline cache always find the file
const factsOf = (k: "type" | "classroom") => Object.values(roomFacts).some((f) => f[k]);
write("room_facts.json", JSON.stringify({
  credits: [
    ...(factsOf("type") ? [{ what: "Room types and capacities", source: "University of Calgary Astra room list", url: "https://ca.aaiscloud.com/UCalgary/", read: "2026-12-05" }] : []), // the day local/astra was exported
    ...(factsOf("classroom") ? [{ what: "Classroom facts", source: "University of Calgary Classroom Search Tool", url: "https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool" }] : []),
  ],
  rooms: roomFacts,
}));
console.log("room facts:", Object.keys(roomFacts).length, "rooms,", Object.values(roomFacts).filter((f) => f.classroom).length, "with classroom facts");
// the library's bookable rooms (scripts/fetch_bookable.py + data/bookable_manual.json), outlined on our plans
write("bookable_rooms.json", JSON.stringify(bookable));
console.log("bookable:", bookable.items.length, "items,", bookable.items.filter((i) => i.label).length, "placed in", bookable.rooms.length, "rooms");
const propsJson = JSON.stringify(allProps);
write("props.json", propsJson);
write("looks.json", JSON.stringify(allLooks));
console.log("props.json", (propsJson.length / 2 ** 20).toFixed(2), "MB,", (gzipSync(propsJson).length / 2 ** 20).toFixed(2), "MB gzipped");
// the doors and building links Explore walks through (explore/doors.ts): the graphs themselves are 8 MB and up
if (existsSync(DATA + "graph/campus.json")) {
  const graphs = entries.filter((b) => existsSync(DATA + `graph/${b.id}.json`)).map((b): NavGraph => read(`graph/${b.id}.json`));
  const doors = findDoors(read("graph/campus.json"), graphs, (n) => {
    const away = ([x, z]: number[]) => Math.hypot(x - n.point[0], z - n.point[1]);
    return (allProps[n.floorId] ?? []).flatMap((p) => (p.kind === "entrance" ? [[p.x, p.z, p.rot]] : [])).sort((a, b) => away(a) - away(b))[0];
  });
  const floors = plans();
  findWays(floors, doors); // what stands at each link: node bake/links.ts lists them
  write("doors.json", JSON.stringify(doors));
  write("party_walls.json", JSON.stringify({ ...partyWalls(floors), ...scanWalls(floors, doors) }));
  console.log("doors:", doors.filter((d) => !d.to).length, "outside,", doors.filter((d) => d.to).length / 2, "links");
} else console.warn("WARNING no data/graph: doors.json not written, Explore has no doors to walk through");
