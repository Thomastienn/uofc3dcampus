// Read-only audit of the small outdoor objects (data/osm_ground.json, data/lamps.json and the hand-placed lists), placed the way
// bake.ts places them: each one standing on a road, on a walkway, in a building, on another object, or far from where it was mapped.
// Usage: node bake/auditProps.ts [out.json]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { inside } from "../src/geometry.ts";
import { bakeOsmGround, lineWidth, project } from "../src/map/ground/osmGround.ts";
import { segDist, type Seg } from "../src/map/ground/placing.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), "utf8"));
const osm = read("osm_ground.json");
const buildings: Record<string, { ring: number[][] }> = read("osm.json").buildings;
const doc = { ...osm, homes: Object.values(buildings).map((b) => b.ring), props: [...osm.props, ...(existsSync(new URL("../../data/lamps.json", import.meta.url)) ? read("lamps.json").lamps : [])] };
const { props, marks } = bakeOsmGround(doc);
const segs = (kind: string): { s: Seg; what: string }[] => osm.lines.filter((l: any) => l.kind === kind).flatMap((l: any) => {
  const p = l.line.map(project);
  return p.slice(1).map((b: any, i: number) => ({ s: [p[i], b, lineWidth(l) / 2] as Seg, what: `${l.highway}${l.crossing ? " crossing" : ""}` }));
});
const roads = segs("road"), paths = segs("path");
const homes = Object.entries(buildings).map(([code, b]) => ({ code, ring: b.ring.map(project) }));
const all = [...Object.entries(props), ["bus_stop", marks.stops.flatMap((s) => [s.x, s.z, s.turn])] as [string, number[]]]
  .flatMap(([kind, v]) => Array.from({ length: v.length / 3 }, (_, i) => ({ kind, x: v[3 * i], z: v[3 * i + 1], turn: v[3 * i + 2] })));
const deep = (p: [number, number], list: typeof roads) => list.map(({ s, what }) => ({ what, d: s[2] - segDist(p, s) })).sort((a, b) => b.d - a.d)[0];
const rows = all.map((a, i) => {
  const p: [number, number] = [a.x, a.z], road = deep(p, roads), path = deep(p, paths);
  const mate = all.find((b, j) => j !== i && Math.hypot(a.x - b.x, a.z - b.z) < 0.4);
  return { ...a, road: road.d > 0 ? `${road.what} ${road.d.toFixed(1)}` : "", path: path.d > 0 ? `${path.what} ${path.d.toFixed(1)}` : "",
    building: homes.find((h) => inside(p, h.ring))?.code ?? "", on: mate?.kind ?? "" };
});
const kinds = [...new Set(rows.map((r) => r.kind))];
console.table(Object.fromEntries(kinds.map((k) => {
  const of = rows.filter((r) => r.kind === k), n = (f: "road" | "path" | "building" | "on") => of.filter((r) => r[f]).length;
  return [k, { all: of.length, road: n("road"), path: n("path"), building: n("building"), on: n("on") }];
})));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
