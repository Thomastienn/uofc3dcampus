// The kerbs along the campus roads and car parks (src/map/ground/kerb/): data/osm_ground.json -> data/bin/kerbs.bin, and
// how high the trees and furniture of scenery.bin beside them stand -> data/bin/stands.bin. Squares of
// SQUARE m, so a stone 16 cm wide keeps its shape in the file's 16-bit positions. Seconds. Run after ground.ts, which ends the paths at them.
import { differenceD, EndType, FillRule, inflatePathsD, JoinType, unionD, type PathsD } from "clipper2-ts";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { binWriter, parseBin } from "../src/bin.ts";
import { Batch, quantize } from "../src/geometry.ts";
import type { KerbsHead } from "../src/map/ground/kerb/draw.ts";
import { kerbLines } from "../src/map/ground/kerb/line.ts";
import { nearLines, paved, segsOf, toD, toRing } from "../src/map/ground/kerb/paved.ts";
import { kerbMesh, type Mesh } from "../src/map/ground/kerb/shape.ts";
import { stands } from "../src/map/ground/kerb/stand.ts";
import { MAP_KINDS, project, ribbon, sitesNow, withSites, type OsmGround } from "../src/map/ground/osmGround.ts";
import { BUS_LOOP } from "../src/map/ground/outdoor.ts";
import { kerbPaint } from "../src/map/ground/paint/kerbs.ts";
import { painted } from "../src/map/ground/paint/paint.ts";
import { overCourt, patches } from "../src/map/ground/paint/paving.ts";
import { terrain } from "../src/map/ground/terrain.ts";

const SQUARE = 200;
const DATA = new URL("../../data/", import.meta.url).pathname, read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const osm: OsmGround = read("osm_ground.json");
const doc = withSites({ ...osm, lines: overCourt(osm.lines), areas: [...osm.areas, BUS_LOOP, ...patches()], homes: Object.values(read("osm.json").buildings as Record<string, { ring: number[][] }>).map((b) => b.ring) }, sitesNow(read("worksites_manual.json").sites, read("amenities.json").closed));
const land = terrain(existsSync(DATA + "terrain.json") ? read("terrain.json") : null);

const lines = nearLines(doc), shape = paved(doc, lines), runs = kerbLines(doc, shape);
const squares = new Map<string, Record<"stone" | "bank", Mesh>>();
const tile = (kind: "stone" | "bank") => ([x, , z]: number[]) => {
  const key = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`;
  return (squares.get(key) ?? squares.set(key, { stone: { pos: [], col: [] }, bank: { pos: [], col: [] } }).get(key)!)[kind];
};
const ways = lines.filter((l) => l.kind === "road").map((l) => ({ id: l.osm ?? "", cls: l.highway ?? "", pts: l.pts, h: l.h, one: !!l.oneway, tags: l.tags ?? {} }));
kerbMesh(runs, land.y, kerbPaint(ways), tile("stone"), tile("bank"));

// the asphalt between the drawn roads and the rounded corners
const drawn = unionD([...segsOf(lines.filter((l) => l.kind === "road")).flatMap(([a, b, h]) => ribbon([a, b], 2 * h)), ...doc.areas.filter((a) => a.kind === "parking" || a.kind === "road").filter((a) => a.rings[0].some(painted)).flatMap((a) => a.rings.map((r) => r.map(project)))]
  .map(toD).map((r) => (r.reduce((s, p, i) => s + p.x * r[(i + 1) % r.length].y - r[(i + 1) % r.length].x * p.y, 0) < 0 ? r.reverse() : r)), FillRule.NonZero, 3);
const corner = new Batch({ mpp: 1, origin: [0, 0] });
const thin = (ps: PathsD, by: number) => inflatePathsD(ps, by, JoinType.Miter, EndType.Polygon, 2, 3);
// slivers under 4 cm lie under the pan
for (const r of toRing(thin(thin(differenceD(shape, drawn, FillRule.NonZero, 3), -0.02), 0.05))) corner.fill([r], MAP_KINDS.road.y, [(MAP_KINDS.road.color >> 16) / 255, ((MAP_KINDS.road.color >> 8) & 255) / 255, (MAP_KINDS.road.color & 255) / 255]);

const w = binWriter(), part = (name: string, pos: number[], col: number[]) => { const { q, o, s } = quantize(pos, [0, 1, 2]); return w.add(name, "fill", q, o, s, col); };
const head: KerbsHead = { squares: [...squares].map(([key, m]) => {
  const [i, j] = key.split(",").map(Number), x = (i + 0.5) * SQUARE, z = (j + 0.5) * SQUARE;
  return { at: [x, land.y(x, z), z], parts: (["stone", "bank"] as const).filter((k) => m[k].pos.length).map((k) => part(k, m[k].pos, m[k].col)) };
}), corners: [] };
const patch = land.drape(corner.fillPos, corner.fillCol);
if (patch.pos.length) head.corners.push(part("corners", patch.pos, patch.col));
const gz = gzipSync(w.pack(head), { level: 9 });
writeFileSync(DATA + "bin/kerbs.bin", gz);
const { buffer, byteOffset, byteLength } = gunzipSync(readFileSync(DATA + "bin/scenery.bin"));
const { head: { trees, props, details } } = parseBin<{ trees: number[]; props?: Record<string, number[]>; details?: Record<string, number[]> }>(buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer);
const places = (a: number[], n: number) => Array.from({ length: a.length / n }, (_, i) => ({ x: a[n * i], z: a[n * i + 1] }));
const up = stands([...places(trees, 4), ...[props, details].flatMap((o) => Object.values(o ?? {})).flatMap((a) => places(a, 3))], [...squares.values()].map((m) => m.stone), [...squares.values()].map((m) => m.bank), land.y);
writeFileSync(DATA + "bin/stands.bin", gzipSync(binWriter().pack({ stands: up }), { level: 9 })); // a header only: every file in bin/ is read as one
console.log("stands", Object.keys(up).length, "trees and things on a bank or a kerb");
const tris = (k: "stone" | "bank") => [...squares.values()].reduce((n, m) => n + m[k].pos.length / 9, 0);
console.log("kerbs", (gz.length / 2 ** 20).toFixed(2), "MB gzipped,", runs.length, "runs,", tris("stone"), "+", tris("bank"), "triangles (stones + banks) in", squares.size, "squares,", patch.pos.length / 9, "at the corners");
