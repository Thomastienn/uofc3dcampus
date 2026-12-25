// The pictures of shared links that show where (src/pages/draw.ts): each room and place inside on its floor plan, each floor, each place outside on the map,
// and the walk between every two buildings, residences and car parks. Writes data/cards/: one pack of PNGs per floor and per start (src/pages/packs.ts), and
// walks.json, the minutes of each walk. A pack whose inputs are as they were is kept, so only the first run takes minutes.
// CARDS="MS ICT" makes those buildings' only (CI). bake/font/: the app's font as a .ttf, which the drawing library needs.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import type { Floor, NavGraph } from "../../schema/floorplan.ts";
import { latLonToWorld } from "../src/campus/model.ts";
import { inside } from "../src/geometry.ts";
import type { Place } from "../src/map/places/places.ts";
import { lotName, type Lot } from "../src/map/places/parking/parking.ts";
import { area, floorSvg, mapSvg, plan, way, type Base, type P } from "../src/pages/draw.ts";
import { pack, slug } from "../src/pages/packs.ts";
import { onFloor, pictured } from "../src/pages/share.ts";
import { merge, navigator } from "../src/route/nav.ts";
import { BEST, minutes } from "../src/route/prefs.ts";

const HERE = new URL(".", import.meta.url).pathname, DATA = `${HERE}../../data/`, OUT = `${DATA}cards/`, CORES = availableParallelism();
// both are read when the library first needs them, so before it is loaded
const FONTS = `${tmpdir()}/campusfinder-fonts.conf`;
writeFileSync(FONTS, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${HERE}font</dir><cachedir>${tmpdir()}/campusfinder-fonts</cachedir></fontconfig>`);
process.env.FONTCONFIG_FILE = FONTS;
process.env.UV_THREADPOOL_SIZE = String(CORES);
const { default: sharp } = await import("sharp");
sharp.concurrency(1);

const text = (f: string) => readFileSync(DATA + f, "utf8"), read = (f: string) => JSON.parse(text(f));
const hash = (...s: string[]) => s.reduce((h, x) => h.update(x), createHash("sha256")).digest("hex").slice(0, 16);
const code = hash(...["bake/cards.ts", "src/pages/draw.ts", "src/pages/packs.ts"].map((f) => readFileSync(`${HERE}../${f}`, "utf8")));
const only = process.env.CARDS?.split(" "), t0 = performance.now();

const old: Record<string, string> = existsSync(`${OUT}made.json`) ? read("cards/made.json") : {}, made: Record<string, string> = {};
let drawn = 0;
/** Small: a chat shows it some 400 px wide, and there are 20,000. */
const png = (svg: string) => sharp(Buffer.from(svg)).resize(800).png({ palette: true, colours: 16, dither: 0, effort: 7 }).toBuffer();
/** Writes pack `file` from its pictures' names and SVGs, unless `key` says it is made; a few at a time, as an SVG of the map is up to 1 MB. */
async function write(file: string, key: string, pictures: () => Iterable<[string, string]>) {
  made[file] = hash(code, key);
  if (old[file] === made[file] && existsSync(`${OUT}${file}.bin`)) return;
  const done = new Map<string, Uint8Array>(), running = new Set<Promise<void>>();
  for (const [name, svg] of pictures()) {
    const p: Promise<void> = png(svg).then((b) => void done.set(name, b)).finally(() => running.delete(p));
    running.add(p), drawn++;
    if (running.size >= CORES) await Promise.race(running);
  }
  await Promise.all(running);
  const bytes = pack(done);
  if (bytes.length > 25e6) throw new Error(`${file}: ${bytes.length} bytes, over the host's 25 MB a file`);
  mkdirSync(`${OUT}${file}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`${OUT}${file}.bin`, bytes);
}

const layout = read("layout.json").buildings, places: Place[] = read("places.json").places, lots: Lot[] = read("parking.json").lots;
const campus: { id: string; names: string[]; file: string }[] = read("campus.json").buildings;
for (const b of campus) {
  if (only && !only.includes(b.id)) continue;
  for (const f of read(b.file).floors as Floor[]) {
    const x = layout[b.id].floors[f.id], here = places.filter((p) => p.floorId === f.id);
    if (!x || !f.spaces.length) continue;
    await write(f.id, JSON.stringify([f.spaces, x, here, b.names[0]]), function* () {
      const p = plan(f, x), where = `${b.names[0] ?? b.id}, ${onFloor(f.level)}`;
      yield ["plan", floorSvg(p, where)];
      const size = (s: (typeof p.spaces)[number]) => (s.box.x1 - s.box.x0) * (s.box.z1 - s.box.z0);
      const rooms = new Map<string, (typeof p.spaces)[number]>();
      for (const s of p.spaces) if (s.kind === "room" && s.label && !(size(s) <= size(rooms.get(s.label) ?? s) && rooms.has(s.label))) rooms.set(s.label, s);
      for (const [label, room] of rooms) yield [slug(label), floorSvg(p, where, { name: `${b.id} ${label}`, at: room.at, room })];
      // a name the floor has twice says no spot
      for (const q of here) if (here.filter((o) => o.name === q.name).length === 1) yield [slug(q.name), floorSvg(p, where, { name: q.name, at: [q.x, q.z], room: p.spaces.find((s) => s.kind === "room" && inside([q.x, q.z], s.ring)) })];
    });
  }
}
const floors = performance.now();

// the map
const ll = (l: [number, number][]) => l.map(([a, b]) => latLonToWorld(a, b));
const GROUND: Record<string, string> = { grass: "#dbe7cf", island: "#dbe7cf", wood: "#c9dcbb", pitch: "#cfe3c0", water: "#bcd9ea", plaza: "#e6e3dc", parking: "#e2e2e2", platform: "#dcdcdc", track: "#e8cfc0" };
const ROAD: Record<string, number> = { trunk: 16, motorway: 16, secondary: 12, tertiary: 10, residential: 8, unclassified: 8 };
const ground = read("osm_ground.json"), all = read("osm_all.json").elements;
type Line = { kind: string; highway?: string; line: [number, number][] };
const lines = (kind: string, color: string, width: (l: Line) => number) => (ground.lines as Line[]).filter((l) => l.kind === kind).map((l) => way(ll(l.line), color, width(l)));
const base: Base = {
  shapes: [
    ...ground.areas.map((a: { kind: string; rings: [number, number][][] }) => area(a.rings.map(ll), GROUND[a.kind])),
    ...lines("path", "#fff", () => 1.8), ...lines("road", "#fff", (l) => ROAD[l.highway?.replace("_link", "") ?? ""] ?? 5), ...lines("rail", "#a8a8a8", () => 1.2),
    ...all.flatMap((e: { tags: Record<string, string>; line?: [number, number][]; members?: { line?: [number, number][] }[] }) => {
      const rings = e.tags.building ? (e.line ? [e.line] : (e.members ?? []).flatMap((m) => (m.line ? [m.line] : []))) : [];
      return rings.length ? [area(rings.map(ll), "#d8d2c8", "#b9b2a6")] : [];
    }),
  ],
  codes: campus.map((b) => ({ code: b.id, at: layout[b.id].center })),
};
const mapKey = hash(text("osm_ground.json"), text("osm_all.json"), text("layout.json"));
const outside = [...places.filter((p) => !p.floorId), ...lots.map((l) => ({ name: lotName(l), x: l.x, z: l.z }))];
await write("spots", mapKey + JSON.stringify(outside), function* () {
  for (const o of outside) if (outside.filter((q) => slug(q.name) === slug(o.name)).length === 1) yield [slug(o.name), mapSvg(base, [[o.x, o.z]], [o.name])];
});

// the walks
interface End { id: string; name: string; at: P; b?: boolean; lot?: boolean }
const models: { code: string; name?: string; centroidLatLon: [number, number] }[] = read("models.json").models;
const ends: End[] = [
  ...pictured(campus, models).filter((p) => !p.code.startsWith("ART_")).map((p) => {
    const b = campus.some((c) => c.id === p.code);
    return { id: p.code, name: p.name.length > 22 ? p.code : p.name, at: b ? layout[p.code].center : latLonToWorld(...models.find((m) => m.code === p.code)!.centroidLatLon), b };
  }),
  ...lots.map((l) => ({ id: slug(lotName(l)), name: lotName(l), at: [l.x, l.z] as P, lot: true })),
].sort((a, b) => (a.id < b.id ? -1 : 1));
const graphs = readdirSync(`${DATA}graph`).filter((f) => f.endsWith(".json") && f !== "inputs.json").sort().map((f) => text(`graph/${f}`));
const walksKey = hash(mapKey, JSON.stringify(ends), only?.join() ?? "", ...graphs, ...["nav", "alt", "ground", "prefs"].map((f) => readFileSync(`${HERE}../src/route/${f}.ts`, "utf8")));
const starts = ends.filter((e) => !only || only.includes(e.id));
let walks: Record<string, Record<string, number>> = {};
if (starts.every((e) => old[`walk/${e.id}`] === hash(code, walksKey) && existsSync(`${OUT}walk/${e.id}.bin`)) && existsSync(`${OUT}walks.json`)) walks = read("cards/walks.json"), starts.forEach((e) => (made[`walk/${e.id}`] = old[`walk/${e.id}`]));
else {
  const nav = merge(graphs.map((g): NavGraph => JSON.parse(g))), find = navigator(nav);
  /** Where a walk starts in a building: its middle on the floor with the most ways out, or the room nearest there that a walk to `goal` leaves from (a corridor may be cut off). */
  const from = (e: End, goal: { id: string; floorId: string; x: number; z: number }) => {
    if (!e.b) return { id: "", floorId: "outdoor", x: e.at[0], z: e.at[1] };
    const own = nav.nodes.filter((n) => n.id.startsWith(`${e.id}/`)), exits = new Map<string, number>();
    for (const n of own) if (n.kind === "exit") exits.set(n.floorId, (exits.get(n.floorId) ?? 0) + 1);
    const floorId = [...exits].sort((a, b) => b[1] - a[1])[0]?.[0] ?? own[0]?.floorId ?? "outdoor", far = (p: number[]) => Math.hypot(p[0] - e.at[0], p[1] - e.at[1]);
    const spots = [{ id: "", floorId, x: e.at[0], z: e.at[1] }, ...own.filter((n) => n.kind === "space" && n.floorId === floorId).sort((a, b) => far(a.point) - far(b.point)).slice(0, 20).map((n) => ({ id: n.id, floorId, x: n.point[0], z: n.point[1] }))];
    return spots.find((s) => find(s, goal, BEST)) ?? spots[0];
  };
  const goal = { id: "", floorId: "outdoor", x: layout.MS.center[0], z: layout.MS.center[1] };
  const at = new Map(ends.map((e) => [e.id, from(e, goal)]));
  for (const a of starts) {
    const w: Record<string, number> = (walks[a.id] = {});
    await write(`walk/${a.id}`, walksKey, function* () {
      for (const b of ends) {
        if ((only ? !starts.includes(b) : false) || b.id <= a.id || (a.lot && b.lot)) continue;
        const r = find(at.get(a.id)!, at.get(b.id)!, BEST);
        if (!r || r.nodes.length < 2) continue;
        w[b.id] = minutes(r.meters, "normal", r.seconds);
        yield [b.id, mapSvg(base, r.nodes.map((n) => n.point as P), [a.name, b.name], w[b.id])];
      }
    });
  }
  writeFileSync(`${OUT}walks.json`, JSON.stringify(walks));
}
writeFileSync(`${OUT}made.json`, JSON.stringify(made));
console.log(`cards: ${drawn} drawn, ${Object.keys(made).length} packs, floors ${((floors - t0) / 1000).toFixed(0)} s, map ${((performance.now() - floors) / 1000).toFixed(0)} s`);
