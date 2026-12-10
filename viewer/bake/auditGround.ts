// Read-only ground audit: models, bridges and the nav graph against the drawn ground (data/terrain.json via map/ground/terrain.ts),
// placed the way the viewer places them (stage.ts baseY, campus/scene.ts nodeY). Changes nothing.
// Regression guard: exits 1 if an exit or building_link edge climbs past FLAG with no rise or as step-free (unmarkedClimb).
// Usage: node bake/auditGround.ts [out.json] [rows per table] [way tags.json]   (needs data/graph/ from scripts/build_graph.py)
// way tags.json: Overpass JSON ({elements: [{id, tags}]}) of the walkway ways, to class path hits; without it (and with no
// tags in data/osm_paths.json) the hits are "unclassified".
// Prints ranked tables, worst first, and writes every row to out.json (default <tmpdir>/ground_audit.json).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname } from "node:path";
import type { NavGraph, NavNode } from "../../schema/floorplan";
import { foundationTris } from "../src/campus/foundation.ts";
import { latLonToWorld } from "../src/campus/model.ts";
import { bottomGap, columnMin, grade, joinFloor, unmarkedClimb, type P3 } from "../src/dev/groundAudit.ts";
import { CLASSES, edgeClass, pathHits, type Edge } from "../src/dev/pathBlock.ts";
import { terrain, type TerrainFile } from "../src/map/ground/terrain.ts";

const ROOT = new URL("../../", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(ROOT + f, "utf8"));
const OUT = process.argv[2] ?? `${tmpdir()}/ground_audit.json`, TOP = Number(process.argv[3] ?? 15), TAGS = process.argv[4];
const FLAG = 0.5; // m off the ground, or between floors a link joins
const STEEP = 1 / 8; // grade past which a walkway that is not steps is suspect
const BAND = 0.1; // m above max(lowest vertex, local 0): a model's footprint edges
const DOOR = 4; // m from an exit or OSM entrance: a path hitting a model there walks in through the door
// confirmed step-free ramps (data/ramps.json, as RAMPS in scripts/build_graph.py): "floor|floor", sorted
const RAMPS = new Set((read("data/ramps.json").ramps as { floors: string[] }[]).map((r) => [...r.floors].sort().join("|")));

const T = terrain(read("data/terrain.json") as TerrainFile);
const baseY = (code: string, x: number, z: number) => T.base(code) ?? T.y(x, z); // stage.ts baseY
const layout: Record<string, { status: string; center: [number, number]; floors: Record<string, { y: number }> }> = read("data/layout.json").buildings;
/** World y of a floor (campus/floors.ts floorY at explode 1); undefined if the floor is not in layout.json. */
function floorY(fid: string) {
  const code = fid.split("/")[0], e = layout[code], f = e?.floors[fid];
  return f && baseY(code, ...e.center) + f.y;
}

// ---- .glb bottoms (Draco, decoded with three's decoder) ----
// three is "type": "module", so require() reads this CommonJS file as ESM and exports nothing: run its source instead
const DRACO = createRequire(import.meta.url).resolve("three/examples/jsm/libs/draco/gltf/draco_decoder.js");
const draco = await new Function("require", "__filename", "__dirname", readFileSync(DRACO, "utf8") + "\nreturn DracoDecoderModule;")(
  createRequire(DRACO), DRACO, dirname(DRACO))();

/** Local positions and triangle indices of every primitive of a .glb.
 *  shortcut: node transforms are ignored, the models (modelkit export) have none; upgrade if one ever does. */
function glbMeshes(file: string) {
  const b = readFileSync(file), n = b.readUInt32LE(12);
  const j = JSON.parse(b.toString("utf8", 20, 20 + n)), bin = b.subarray(28 + n);
  const out: { pos: number[]; tris: number[] }[] = [];
  for (const m of j.meshes)
    for (const p of m.primitives) {
      const ext = p.extensions?.KHR_draco_mesh_compression;
      if (!ext) throw new Error(`${file}: primitive without Draco (bake/models.ts expects Draco)`);
      const v = j.bufferViews[ext.bufferView], data = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
      const dec = new draco.Decoder(), mesh = new draco.Mesh(), arr = new draco.DracoFloat32Array(), face = new draco.DracoInt32Array();
      if (!dec.DecodeArrayToMesh(data, data.byteLength, mesh).ok()) throw new Error(`${file}: Draco decode failed`);
      dec.GetAttributeFloatForAllPoints(mesh, dec.GetAttributeByUniqueId(mesh, ext.attributes.POSITION), arr);
      const pos = Array.from({ length: mesh.num_points() * 3 }, (_, i) => arr.GetValue(i)), tris: number[] = [];
      for (let f = 0; f < mesh.num_faces(); f++) dec.GetFaceFromMesh(mesh, f, face), tris.push(face.GetValue(0), face.GetValue(1), face.GetValue(2));
      for (const o of [dec, mesh, arr, face]) draco.destroy(o);
      out.push({ pos, tris });
    }
  return out;
}

/** Triangle edges with both ends at the model's bottom (skirt or local 0), in world space at `at`.
 *  `min`: lowest y of the whole model, not of this primitive (a roof primitive's own bottom is the roof). */
function bottomEdges({ pos, tris }: { pos: number[]; tris: number[] }, at: P3, min: number) {
  const top = Math.max(min, 0) + BAND, seen = new Set<number>(), out: [P3, P3][] = [];
  const w = (i: number): P3 => [at[0] + pos[3 * i], at[1] + pos[3 * i + 1], at[2] + pos[3 * i + 2]];
  for (let t = 0; t < tris.length; t += 3)
    for (const [a, b] of [[tris[t], tris[t + 1]], [tris[t + 1], tris[t + 2]], [tris[t + 2], tris[t]]]) {
      const k = Math.min(a, b) * 1e7 + Math.max(a, b);
      if (pos[3 * a + 1] > top || pos[3 * b + 1] > top || seen.has(k)) continue;
      seen.add(k), out.push([w(a), w(b)]);
    }
  return out;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const xz = (p: number[]) => `${p[0].toFixed(0)},${p[1].toFixed(0)}`;

// ---- a. models, b. bridges ----
const models = [], bridges = [], tris: number[] = [], owner: string[] = []; // world triangles for d. path hits
for (const code of readdirSync(ROOT + "models").sort()) {
  const glb = `${ROOT}models/${code}/${code}.glb`;
  if (code.startsWith("_") || !existsSync(glb)) continue;
  const meta = read(`models/${code}/meta.json`);
  const [x, z] = latLonToWorld(...(meta.centroid_latlon as [number, number])), y = baseY(code, x, z), ms = glbMeshes(glb);
  for (const { pos, tris: ts } of ms) for (const i of ts) tris.push(x + pos[3 * i], y + pos[3 * i + 1], z + pos[3 * i + 2]);
  for (let t = owner.length; t < tris.length / 9; t++) owner.push(code);
  if (code.startsWith("BR_")) {
    const deck = y + meta.levels.deck_z;
    for (const [nb, s] of Object.entries(meta.joins as Record<string, string>)) {
      const fid = joinFloor(nb, s), fy = fid ? floorY(fid) ?? floorY(fid.replace("/F0", "/F")) : undefined; // HNSC/F2
      bridges.push({ code, joins: fid ?? `${nb}: ${s}`, deckY: r2(deck), floorY: fy === undefined ? null : r2(fy), diff: fy === undefined ? null : r2(deck - fy),
        groundAtOriginBuilt: meta.levels.viewer_ground_y_at_origin, groundAtOriginNow: r2(y) });
    }
    continue;
  }
  const min = Math.min(...ms.map((m) => Math.min(...m.pos.filter((_, i) => i % 3 === 1))));
  // the viewer's foundations (campus/exterior.ts) fill the gap under wall feet, so they count as model geometry below them
  const f = foundationTris(ms.flatMap(({ pos, tris: ts }) => ts.flatMap((i) => [x + pos[3 * i], y + pos[3 * i + 1], z + pos[3 * i + 2]])), y, T.y);
  const found = { pos: f.map((v, i) => v - [x, y, z][i % 3]), tris: [...Array(f.length / 3).keys()] };
  const g = bottomGap(ms.flatMap((m) => bottomEdges(m, [x, y, z], min)), y, T.y, columnMin([...ms, found], [x, y, z]));
  models.push({ code, on: T.base(code) === undefined ? "origin" : "base", y: r2(y), float: r2(g.float), sink: r2(g.sink), floatAt: g.floatAt.map(Math.round), sinkAt: g.sinkAt.map(Math.round) });
}

// ---- c. nav graph ----
const graphs = new Map<string, NavGraph>();
for (const f of readdirSync(ROOT + "data/graph")) if (f !== "inputs.json") graphs.set(f.replace(/\.json$/, ""), read(`data/graph/${f}`)); // inputs.json: build_graph.py stamp
const campus = graphs.get("campus")!;
const nodes = new Map<string, NavNode>();
for (const g of graphs.values()) for (const n of g.nodes) nodes.set(n.id, n);
const nodeY = (n: NavNode) => (n.floorId === "outdoor" ? n.y ?? T.y(...n.point) : floorY(n.floorId) ?? T.y(...n.point)); // campus/scene.ts nodeY

const exits = [], rises = [];
for (const [b, g] of graphs) {
  if (b === "campus" || layout[b]?.status !== "placed") continue;
  for (const n of g.nodes) if (n.kind === "exit") exits.push({ id: n.id, at: xz(n.point), floorY: r2(nodeY(n)), groundY: r2(T.y(...n.point)), diff: r2(nodeY(n) - T.y(...n.point)) });
  for (const e of g.edges) {
    if (e.rise === undefined) continue;
    const world = nodeY(nodes.get(e.to)!) - nodeY(nodes.get(e.from)!);
    rises.push({ from: e.from, to: e.to, kind: e.kind, rise: e.rise, worldRise: r2(world), diff: r2(e.rise - world) });
  }
}
// OSM footprints: walkways inside one are drawn on the ground, though OSM may map a bridge, tunnel or indoor way there
const rings = Object.entries(read("data/osm.json").buildings as Record<string, { ring: [number, number][] }>).map(([code, f]) => {
  const pts = f.ring.map((p) => latLonToWorld(...p)), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return { code, pts, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
});
const inRing = (pts: [number, number][], x: number, z: number) =>
  pts.reduce((c, p, i) => { const q = pts[(i + 1) % pts.length]; return (p[1] > z) !== (q[1] > z) && x < p[0] + ((z - p[1]) * (q[0] - p[0])) / (q[1] - p[1]) ? !c : c; }, false);
/** Code of the footprint nearest a point (by its bounding box), to say where a slope is. */
const nearest = ([x, z]: number[]) =>
  rings.reduce((m, r) => { const d = Math.hypot(Math.max(r.box[0] - x, 0, x - r.box[2]), Math.max(r.box[1] - z, 0, z - r.box[3])); return d < m[1] ? [r.code, d] as [string, number] : m; }, ["", Infinity] as [string, number]);
const links = new Map<string, { floors: string; edges: number; at: string; ys: string; diff: number }>(), exitEdges = [], slopes = [], unmarked = [];
for (const e of campus.edges) {
  const a = nodes.get(e.from)!, b = nodes.get(e.to)!, rise = nodeY(b) - nodeY(a);
  if ((e.kind === "building_link" || a.kind === "exit") && unmarkedClimb(e, rise, FLAG) && !RAMPS.has([a.floorId, b.floorId].sort().join("|")))
    unmarked.push({ from: e.from, to: e.to, kind: e.kind, rise: e.rise ?? null, worldRise: r2(rise), accessible: e.accessible });
  if (e.kind === "building_link") { // one row per pair of floors: a corridor end often links several times
    const [p, q] = [a, b].sort((m, n) => (m.floorId < n.floorId ? -1 : 1)), k = `${p.floorId}-${q.floorId}`, l = links.get(k);
    if (l) l.edges++;
    else links.set(k, { floors: k, edges: 1, at: xz(p.point), ys: `${r2(nodeY(p))}/${r2(nodeY(q))}`, diff: r2(nodeY(p) - nodeY(q)) });
  } else if (a.kind === "exit") exitEdges.push({ exit: e.from, to: e.to, at: xz(b.point), meters: e.meters, rise: r2(rise), grade: r2(grade(rise, e.meters)) });
  else if (a.floorId === "outdoor" && b.floorId === "outdoor" && e.accessible) {
    const [code, d] = nearest(a.point);
    slopes.push({ from: e.from, to: e.to, at: xz(a.point), near: `${code} ${d.toFixed(0)} m`, meters: e.meters, rise: r2(rise), grade: r2(grade(rise, e.meters)) });
  }
}

const insideCount = new Map<string, number>();
for (const n of campus.nodes) {
  const [x, z] = n.point, r = rings.find((r) => x >= r.box[0] && x <= r.box[2] && z >= r.box[1] && z <= r.box[3] && inRing(r.pts, x, z));
  if (r) insideCount.set(r.code, (insideCount.get(r.code) ?? 0) + 1);
}
const inside = [...insideCount].map(([code, n]) => ({ code, outdoorNodes: n }));

// ---- d. outdoor walkways through models ----
type Way = { id: number; nodes: number[]; tags?: Record<string, string> } & Record<string, unknown>;
const osmPaths: { ways: Way[]; entrances: { at: [number, number] }[] } = read("data/osm_paths.json");
const fileTags = new Map<number, Record<string, string>>(
  TAGS ? (JSON.parse(readFileSync(TAGS, "utf8")).elements as { id: number; tags: Record<string, string> }[]).map((e) => [e.id, e.tags]) : []);
const tagged = !!TAGS || osmPaths.ways.some((w) => Object.keys(w).some((k) => !["id", "highway", "nodes", "ring"].includes(k)));
const wayTags = new Map(osmPaths.ways.map(({ id, nodes: _, ring: __, tags, ...own }) => [id, { ...own, ...tags, ...fileTags.get(id) } as Record<string, string>]));
const nodeWays = new Map<string, Set<number>>(); // graph node id -> ways; split nodes are "osm/<way>/<at>"
for (const w of osmPaths.ways) for (const n of w.nodes) (nodeWays.get(`osm/${n}`) ?? nodeWays.set(`osm/${n}`, new Set()).get(`osm/${n}`)!).add(w.id);
const waysOf = (id: string) => { const p = id.split("/"); return p.length > 2 ? new Set([Number(p[1])]) : nodeWays.get(id) ?? new Set<number>(); };
const walks = new Map<string, Edge>();
for (const e of campus.edges) {
  const a = nodes.get(e.from)!, b = nodes.get(e.to)!, k = [e.from, e.to].sort().join("|");
  if (a.floorId === "outdoor" && b.floorId === "outdoor" && !walks.has(k)) walks.set(k, { from: e.from, to: e.to, a: a.point, b: b.point, ya: a.y, yb: b.y });
}
const doors = [...[...graphs.values()].flatMap((g) => g.nodes.filter((n) => n.kind === "exit").map((n) => n.point)),
  ...osmPaths.entrances.map((e) => latLonToWorld(...e.at))];
const hits = pathHits(tris, owner, [...walks.values()], T.y).map((h) => {
  const ws = [...waysOf(h.from)].filter((w) => waysOf(h.to).has(w)), cls = tagged ? edgeClass(ws.map((w) => wayTags.get(w)!)) : "unclassified";
  const door = doors.some((p) => Math.hypot(p[0] - h.at[0], p[1] - h.at[1]) < DOOR);
  return { ...h, at: h.at.map(Math.round), ways: ws, cls, door, flagged: !door && ["plain", "steps", "unclassified"].includes(cls) };
});
const byCode = new Map<string, typeof hits>();
for (const h of hits) (byCode.get(h.code) ?? byCode.set(h.code, []).get(h.code)!).push(h);
const blocks = [...byCode].map(([code, hs]) => ({ code, edges: hs.length, flagged: hs.filter((h) => h.flagged).length,
  door: hs.filter((h) => h.door).length, classes: CLASSES.map((c) => [c, hs.filter((h) => h.cls === c).length]).filter((c) => c[1]).map((c) => c.join(" ")).join(", "),
  at: (hs.find((h) => h.flagged) ?? hs[0]).at }));

// ---- report ----
type Row = Record<string, unknown>;
function table<R extends Row>(title: string, rows: R[], size: (r: R) => number, flagged: (r: R) => boolean) {
  rows.sort((a, b) => size(b) - size(a));
  console.log(`\n## ${title}: ${rows.filter(flagged).length} flagged of ${rows.length}`);
  if (!rows.length) return;
  const keys = Object.keys(rows[0]), cell = (v: unknown) => (Array.isArray(v) ? v.join(",") : String(v));
  const top = rows.slice(0, TOP), width = keys.map((k) => Math.max(k.length, ...top.map((r) => cell(r[k]).length)));
  for (const r of [Object.fromEntries(keys.map((k) => [k, k])), ...top]) console.log(keys.map((k, i) => cell(r[k]).padEnd(width[i])).join("  "));
}
const abs = (v: unknown) => Math.abs(Number(v) || 0);
table("a. models: bottom float above ground (m)", models, (r) => r.float, (r) => r.float > FLAG);
table("a. models: ground over the ground floor, sink (m)", [...models], (r) => r.sink, (r) => r.sink > FLAG);
table("b. bridges BR_*: deck y - joined floor y (m)", bridges, (r) => abs(r.diff), (r) => abs(r.diff) > FLAG);
table("c. building_link floor pairs: world y difference of the joined floors (m)", [...links.values()], (r) => abs(r.diff), (r) => abs(r.diff) > FLAG);
table("c. exit nodes: floor y - ground y at the door (m)", exits, (r) => abs(r.diff), (r) => abs(r.diff) > FLAG);
table("c. exit -> walkway edges: rise (m) and grade", exitEdges, (r) => abs(r.rise), (r) => abs(r.rise) > FLAG);
table("c. stair/elevator edges: rise - world rise (m)", rises, (r) => abs(r.diff), (r) => abs(r.diff) > FLAG);
table(`c. outdoor walkways (not steps) steeper than 1:${1 / STEEP}`, slopes, (r) => r.grade, (r) => r.grade > STEEP);
table("c. outdoor walkway nodes inside a building footprint (count)", inside, (r) => r.outdoorNodes, () => true);
table(`c. GUARD: exit / building_link edges climbing over ${FLAG} m with no rise or step-free`, unmarked, (r) => abs(r.worldRise), () => true);
table(`d. models crossed by outdoor walkways at ground + 1 / 2 m (flagged: plain, steps or unclassified, over ${DOOR} m from a door)`,
  blocks, (r) => r.flagged, (r) => r.flagged > 0);
console.log("\nc. outdoor walkway nodes vs ground: 0 by construction (campus/scene.ts nodeY: on the terrain, or on the bridge deck y)");
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ flagM: FLAG, steep: STEEP, models, bridges, links: [...links.values()], exits, exitEdges, rises, slopes, inside, unmarked, blocks, pathHits: hits }, null, 1));
console.log(`\nwrote ${OUT}`);
if (unmarked.length) console.error(`FAIL: ${unmarked.length} climbing edges unmarked (rebuild with scripts/build_graph.py?)`), (process.exitCode = 1);
