// Authoring aid for data/interiors (guide: local/redo/INDOOR_AUTHORING.md). Node runs it as is, from the repo root:
//   node scripts/indoor.ts <placeId>          building, floor, room outline, doors and authored items in the room frame,
//                                             and a top-down PNG of them (local/indoor/<placeId>.png, --out to change)
//   node scripts/indoor.ts <placeId> --init   the same with a frame suggested from the room: origin at a corner, +x along
//                                             the room's long box, +z away from the nearest door (--wall: +z off the wall
//                                             nearest the place's point, origin on it)
//   node scripts/indoor.ts --areas [dir]      every place by authoring area, to dir/<area>.txt (default local/redo/areas)
//   node scripts/indoor.ts --stats            props and triangles of the authored interiors, by area
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { BuildingFile, NavGraph, Point } from "../schema/floorplan";
import { interiorInfos } from "../viewer/bake/interiorModels.ts";
import { footprint, fromFrame, roomOf, toFrame, type AuthoredPlace, type Bounds, type InteriorFile, type RoomFrame } from "../viewer/src/interior/authored.ts";
import { nearestWall } from "../viewer/src/interior/placeProps.ts";
import { obb } from "../viewer/src/interior/planProps/shapes.ts";
import { inside, toWorld, type Xform } from "../viewer/src/geometry.ts";
import type { Place } from "../viewer/src/map/places/places.ts";

const ROOT = new URL("../", import.meta.url).pathname, DATA = ROOT + "data/";
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const places: Place[] = read("places.json").places;
const files: Record<string, InteriorFile> = Object.fromEntries(readdirSync(DATA + "interiors").filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), read(`interiors/${f}`)]));
const r2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (p: Point) => `(${r2(p[0])}, ${r2(p[1])})`;

/** The data/interiors file a place belongs in. */
export function areaOf(p: Place) {
  if (p.kind === "gym") return "rec";
  if (p.kind === "vending") return "food_other";
  if ((p.b === "MH" || p.b === "MSC") && (["food", "cafe", "shop", "atm"].includes(p.kind) || /lounge|seating|eating/i.test(p.name))) return "machall";
  if (p.kind === "service" && !/eating area/i.test(p.name)) return "service";
  return "food_other";
}

function models() {
  const m = new Map<string, Bounds & { tris: number }>(interiorInfos());
  m.set("paint", { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5], tris: 12 });
  return m;
}

const arg = process.argv[2];
if (!arg) {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
  process.exit(1);
}

if (arg === "--areas") {
  const dir = process.argv[3] ?? ROOT + "local/redo/areas";
  mkdirSync(dir, { recursive: true });
  for (const area of ["machall", "food_other", "rec", "service"]) {
    const rows = places.filter((p) => areaOf(p) === area).map((p) => [p.id, p.name, p.kind, p.b ?? "-", p.floorId ?? "-", p.room ?? "-"].join("\t"));
    writeFileSync(`${dir}/${area}.txt`, `# id\tname\tkind\tbuilding\tfloor\troom (scripts/indoor.ts --areas)\n${rows.join("\n")}\n`);
    console.log(area, rows.length, "places");
  }
  process.exit(0);
}

if (arg === "--stats") {
  const m = models();
  for (const [area, f] of Object.entries(files)) {
    let props = 0, tris = 0;
    for (const e of f.places) {
      for (const it of e.items) (props += it.n ?? 1), (tris += (it.n ?? 1) * (m.get(it.model)?.tris ?? 0));
      for (const _ of e.signs ?? []) (props += 1), (tris += 2);
    }
    console.log(`${area}: ${f.places.length} places, ${props} props, ${tris} triangles`);
  }
  process.exit(0);
}

// ---------- one place ----------
const p = places.find((q) => q.id === arg);
if (!p) throw new Error(`no place ${arg} in data/places.json`);
const [file, e] = Object.entries(files).flatMap(([n, f]) => f.places.filter((q) => q.id === arg).map((q) => [n, q] as const))[0] ?? [];
const floorId = e?.floor ?? p.floorId;
const b = (p.b ?? floorId?.split("/")[0])!;
console.log(`${p.id}: ${p.name} (${p.kind}), building ${p.b}, floor ${p.floorId ?? "unknown"}, room ${p.room ?? "-"}, ${p.precision}, point ${fmt([p.x, p.z])}`);
console.log(`area ${areaOf(p)}: ${e ? `authored in data/interiors/${file}.json` : "not authored yet"}`);
if (!floorId) throw new Error("no floor: give the entry a floor id");
const entry = read("campus.json").buildings.find((q: { id: string }) => q.id === b);
const bf: BuildingFile = read(entry.file);
const floor = bf.floors.find((f) => f.id === floorId)!;
const x: Xform = read("layout.json").buildings[b].floors[floorId];
const room = roomOf(floor, x, e ?? {}, p);
if (!room) console.log("no room holds the point: give the entry a room label");
const poly = room?.poly ?? [[p.x - 5, p.z - 5], [p.x + 5, p.z - 5], [p.x + 5, p.z + 5], [p.x - 5, p.z + 5]];
const graph: NavGraph | null = existsSync(DATA + `graph/${b}.json`) ? read(`graph/${b}.json`) : null;
const doors = (graph?.nodes ?? []).filter((n) => n.floorId === floorId && (n.kind === "door" || n.kind === "exit"));
const mine = doors.filter((d) => poly.some((q) => Math.hypot(q[0] - d.point[0], q[1] - d.point[1]) < 1) || inside(d.point, poly)
  || poly.some((q, i) => { const o = poly[(i + 1) % poly.length], l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; // on an edge
    const t = Math.max(0, Math.min(1, ((d.point[0] - q[0]) * (o[0] - q[0]) + (d.point[1] - q[1]) * (o[1] - q[1])) / (l * l)));
    return Math.hypot(q[0] + t * (o[0] - q[0]) - d.point[0], q[1] + t * (o[1] - q[1]) - d.point[1]) < 0.6; }));

/** A frame from the room's box: corner origin, room in x [0, W], z [0, D], +z away from the nearest door. */
function suggest(): RoomFrame {
  if (process.argv.includes("--wall")) {
    const w = nearestWall([p!.x, p!.z], [poly])!;
    return { origin: [r2(w.q[0]), r2(w.q[1])], rot: Math.round((Math.atan2(w.nx, w.nz) * 1800) / Math.PI) / 10 };
  }
  const o = obb(poly);
  let rot = Math.atan2(o.ux, o.uz);
  const near = mine.map((d) => d.point).sort((a, c) => Math.hypot(a[0] - o.x, a[1] - o.z) - Math.hypot(c[0] - o.x, c[1] - o.z))[0];
  if (near && (near[0] - o.x) * o.ux + (near[1] - o.z) * o.uz > 0) rot += Math.PI; // the door on the +z side: turn around
  rot = Math.round((rot * 1800) / Math.PI) / 10;
  const f = { origin: [o.x, o.z] as Point, rot };
  const [cx, cz] = toFrame(f, -o.w / 2, -o.d / 2);
  return { origin: [r2(cx), r2(cz)], rot };
}
const frame: RoomFrame = e?.frame && !process.argv.includes("--init") && !process.argv.includes("--wall") ? e.frame : suggest();
const local = (q: Point) => fromFrame(frame, q);
console.log(`frame ${e?.frame === frame ? "(entry)" : "(suggested)"}: ${JSON.stringify(frame)}`);
if (room) console.log(`room ${room.s.label ?? "-"} (${room.s.kind}, space ${room.s.id}) in the frame: ${room.poly.map((q) => fmt(local(q))).join(" ")}`);
console.log(`place point in the frame: ${fmt(local([p.x, p.z]))}`);
for (const d of mine) console.log(`door ${d.id} at ${fmt(local(d.point))}${d.kind === "exit" ? " (exit)" : ""}`);
const m = models();
for (const [i, it] of (e?.items ?? []).entries()) {
  const bd = m.get(it.model), size = bd ? `${r2((bd.max[0] - bd.min[0]) * (it.w ?? 1))} x ${r2((bd.max[2] - bd.min[2]) * (it.d ?? 1))} m, ${bd.tris} tris` : "unknown model";
  console.log(`item ${i} ${it.model} at (${it.x}, ${it.z}) rot ${it.rot ?? 0}${it.n ? ` n ${it.n} step ${it.step}` : ""}: ${size}${it.note ? `, ${it.note}` : ""}`);
}
for (const s of e?.signs ?? []) console.log(`sign "${s.text}" at (${s.x}, ${s.z}) rot ${s.rot ?? 0}, ${s.w} m wide, y ${s.y}`);

// ---------- top-down PNG: world x right, world z down (the map seen from above, north up) ----------
const xs = poly.map((q) => q[0]), zs = poly.map((q) => q[1]);
const [x0, x1, z0, z1] = [Math.min(...xs) - 3, Math.max(...xs) + 3, Math.min(...zs) - 3, Math.max(...zs) + 3];
const S = Math.min(40, 720 / Math.max(x1 - x0, z1 - z0)), W = Math.ceil((x1 - x0) * S), H = Math.ceil((z1 - z0) * S);
const px = (q: Point) => `${r2((q[0] - x0) * S)},${r2((q[1] - z0) * S)}`;
const path = (r: Point[]) => `M${r.map(px).join("L")}Z`;
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (q: Point, t: string, c = "#222222", size = 11) => `<text x="${px(q).split(",")[0]}" y="${px(q).split(",")[1]}" font-size="${size}" fill="${c}" font-family="sans-serif" text-anchor="middle">${esc(t)}</text>`;
const svg: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ffffff"/>`];
for (const s of floor.spaces.filter((s) => s.polygon.length > 2)) {
  const r = s.polygon.map((q) => toWorld(x, q[0], q[1]));
  if (!r.some(([a, c]) => a > x0 && a < x1 && c > z0 && c < z1)) continue;
  svg.push(`<path d="${path(r)}" fill="${r === room?.poly || s === room?.s ? "#f4f1e8" : "#eeeeee"}" stroke="#999999" stroke-width="1"/>`);
  if (s !== room?.s && s.label) svg.push(text(r.reduce((a, q) => [a[0] + q[0] / r.length, a[1] + q[1] / r.length], [0, 0]), s.label, "#888888", 10));
}
if (room) svg.push(`<path d="${path(room.poly)}" fill="none" stroke="#000000" stroke-width="2"/>`);
// 1 m grid of the frame over the room, labelled every 5 m
const lp = poly.map(local), [lx0, lx1, lz0, lz1] = [Math.floor(Math.min(...lp.map((q) => q[0]))), Math.ceil(Math.max(...lp.map((q) => q[0]))), Math.floor(Math.min(...lp.map((q) => q[1]))), Math.ceil(Math.max(...lp.map((q) => q[1])))];
for (let a = lx0; a <= lx1; a++) svg.push(`<path d="M${px(toFrame(frame, a, lz0))}L${px(toFrame(frame, a, lz1))}" stroke="${a % 5 ? "#ddddee" : "#9999bb"}" stroke-width="${a ? 0.5 : 1.5}"/>`, a % 5 ? "" : text(toFrame(frame, a, lz0 - 0.6), `x${a}`, "#666699", 10));
for (let c = lz0; c <= lz1; c++) svg.push(`<path d="M${px(toFrame(frame, lx0, c))}L${px(toFrame(frame, lx1, c))}" stroke="${c % 5 ? "#ddddee" : "#9999bb"}" stroke-width="${c ? 0.5 : 1.5}"/>`, c % 5 ? "" : text(toFrame(frame, lx0 - 0.8, c), `z${c}`, "#666699", 10));
svg.push(`<path d="M${px(toFrame(frame, 0, 0))}L${px(toFrame(frame, 1.5, 0))}" stroke="#dd2222" stroke-width="3"/><path d="M${px(toFrame(frame, 0, 0))}L${px(toFrame(frame, 0, 1.5))}" stroke="#2222dd" stroke-width="3"/>`);
for (const d of mine) svg.push(`<circle cx="${px(d.point).split(",")[0]}" cy="${px(d.point).split(",")[1]}" r="5" fill="#ee8800"/>`);
svg.push(`<circle cx="${px([p.x, p.z]).split(",")[0]}" cy="${px([p.x, p.z]).split(",")[1]}" r="4" fill="#cc00cc"/>`, text([p.x, p.z + 0.8], p.name, "#cc00cc"));
for (const [i, it] of (e?.items ?? []).entries()) {
  const bd = m.get(it.model);
  if (!bd) continue;
  for (const r of footprint(it, frame, bd)) svg.push(`<path d="${path(r)}" fill="${it.c ?? "#88aabb"}" fill-opacity="0.6" stroke="#223344" stroke-width="1"/>`);
  const t = ((it.rot ?? 0) * Math.PI) / 180, at = toFrame(frame, it.x, it.z), tip = toFrame(frame, it.x + 0.6 * Math.sin(t), it.z + 0.6 * Math.cos(t));
  svg.push(`<path d="M${px(at)}L${px(tip)}" stroke="#dd2222" stroke-width="2"/>`, text(at, `${i} ${it.model}`, "#000000", 10));
}
for (const s of e?.signs ?? []) {
  const t = ((s.rot ?? 0) * Math.PI) / 180, h = s.w / 2;
  svg.push(`<path d="M${px(toFrame(frame, s.x - h * Math.cos(t), s.z + h * Math.sin(t)))}L${px(toFrame(frame, s.x + h * Math.cos(t), s.z - h * Math.sin(t)))}" stroke="${s.c ?? "#555555"}" stroke-width="4"/>`);
}
svg.push(text([x0 + (x1 - x0) / 2, z0 + 1], `${p.id} ${floorId}  red x, blue z of the frame  orange: doors  1 m grid`, "#000000", 12), "</svg>");
const oi = process.argv.indexOf("--out"), out = oi > 0 ? process.argv[oi + 1] : `${ROOT}local/indoor/${p.id}.png`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out.replace(/\.png$/, ".svg"), svg.join("\n"));
// Chrome, as bakeRaster.ts: ImageMagick's own SVG reader draws every stroke black
execFileSync("google-chrome", ["--headless", "--disable-gpu", "--no-sandbox", `--screenshot=${out}`, `--window-size=${W},${H}`, `file://${out.replace(/\.png$/, ".svg")}`], { stdio: "ignore" });
console.log("png", out);
console.log(`app: cd viewer && npm run dev, open http://localhost:5173/?dev, search "${p.name}", pick it, show floor ${floorId}`);
