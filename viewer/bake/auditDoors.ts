// Read-only check of the doors and openings Explore 3D uses inside the buildings against the floor plans: the plan's walls
// (campus/building.ts wallRuns) cut by the graph's doors (explore/indoor), walked through with Explore's own collision.
// Usage: node bake/auditDoors.ts [out.json] [building ...]   (needs data/graph/ from scripts/build_graph.py)
// Prints counts per building and writes every finding to out.json (default <tmpdir>/door_audit.json).
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import type { BuildingFile, NavGraph, NavNode, Point } from "../../schema/floorplan";
import { planWalls, type LayoutEntry } from "../src/campus/building.ts";
import type { BuiltFloor } from "../src/campus/scene";
import { doorways } from "../src/explore/indoor/walking/doorways.ts";
import { partitions, runs } from "../src/explore/indoor/walking/partitions.ts";
import { inside, rings, toWorld } from "../src/geometry.ts";
import { drawn } from "../src/route/graphs.ts";
import { read } from "./groundFit.ts";

const OUT = process.argv[2] ?? `${tmpdir()}/door_audit.json`, ONLY = process.argv.slice(3);
const STEP = 0.02, HAIR = 0.04; // m: sampling along a wall line; probe off it (outlines that share a line stand up to 0.03 apart, walls 0.07 or more)
const OPEN_W = 2.2; // m, an opening wider than this is open floor, not a doorway (scripts/nav_doors.py DOOR)

type Finding = { b: string; f: string; id: string; at: Point; what: string; m?: number };
const found: Finding[] = [], doorsOf: Record<string, number> = {};
const layout: Record<string, LayoutEntry> = read("data/layout.json").buildings;

for (const [b, entry] of Object.entries(layout)) {
  if (ONLY.length && !ONLY.includes(b) || !entry.floors || !Object.keys(entry.floors).length) continue;
  const d: BuildingFile = read(`data/${b}.json`), graph: NavGraph = drawn(read(`data/graph/${b}.json`));
  for (const floor of d.floors) {
    const x = entry.floors[floor.id], spaces = floor.spaces;
    if (!x || !spaces.length) continue;
    const prims = new Map(floor.primitives.map((p) => [p.id, p]));
    const raster = !!floor.walls?.length || !spaces.some((s) => s.shapeIds.length); // a scanned page: its walls are traced lines, its spaces rough
    const polys = spaces.map((s) => s.polygon.map((p) => toWorld(x, ...p) as Point));
    const shapes = polys.map((r, k) => { // with the holes: `polygon` is the largest ring only
      const all = spaces[k].shapeIds.flatMap((id) => { const p = prims.get(id); return p?.kind === "path" ? rings(p.commands).map((c) => c.map((q) => toWorld(x, ...q) as Point)) : []; });
      return all.length > 1 ? all : [r];
    });
    const boxes = polys.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]);
    // walls as bake.ts writes them, with the space each belongs to
    const seg: number[] = [], owner: number[] = [];
    if (raster) for (const w of floor.walls ?? []) w.slice(1).forEach((q, i) => seg.push(...toWorld(x, ...w[i]), ...toWorld(x, ...q)));
    else for (const { space, run } of planWalls(floor, x.mpp))
      run.slice(1).forEach((q, i) => { seg.push(...toWorld(x, ...run[i]), ...toWorld(x, ...q)); owner.push(space); });
    const outline = new Set(floor.features.filter((f) => f.kind === "floor_outline").flatMap((f) => f.shapeIds));
    const shell = floor.primitives.flatMap((p) => p.kind === "path" && outline.has(p.id) ? rings(p.commands) : [])
      .flatMap((r) => r.flatMap((p, i) => [...toWorld(x, ...p), ...toWorld(x, ...r[(i + 1) % r.length])]));
    const f = { id: floor.id, walls: new Float32Array([...seg, ...shell]), shell: seg.length } as unknown as BuiltFloor;
    const at = (p: Point) => polys.flatMap((_, k) => p[0] >= boxes[k][0] && p[0] <= boxes[k][2] && p[1] >= boxes[k][1] && p[1] <= boxes[k][3] && shapes[k].reduce((odd, ring) => odd !== inside(p, ring), false) ? [k] : []);

    const label = new Map(spaces.map((s) => [s.id, s.label]));
    const nodes = graph.nodes.filter((n) => n.floorId === floor.id), byId = new Map(nodes.map((n) => [n.id, n]));
    const links = new Map(nodes.map((n) => [n, [] as NavNode[]]));
    for (const e of graph.edges) {
      const p = byId.get(e.from), q = byId.get(e.to);
      if (e.kind === "walk" && p && q) links.get(p)!.push(q), links.get(q)!.push(p);
    }
    const openings = doorways(nodes, links), { world } = partitions(f, openings), cut = new Map(openings.map((o) => [o.path.find((n) => n.kind === "door")!.id, o]));
    const root = new Map(nodes.map((n) => [n, n]));
    const top = (n: NavNode): NavNode => { while (root.get(n) !== n) n = root.get(n)!; return n; };
    for (const n of nodes) if (n.kind !== "door") for (const o of links.get(n)!) if (o.kind !== "door") root.set(top(n), top(o));

    for (const n of nodes) {
      if (n.kind !== "door") continue;
      doorsOf[b] = (doorsOf[b] ?? 0) + 1;
      const say = (what: string, m?: number) => found.push({ b, f: floor.id, id: n.id, at: n.point, what: raster ? `scan: ${what}` : what, ...(m != null && { m: Math.round(m * 100) / 100 }) });
      // the plan's own opening at the door: how far both sides of its line stay floor
      let edge = Infinity, rot = 0, px = n.point[0], pz = n.point[1];
      shapes.forEach((rs, k) => {
        if (n.point[0] < boxes[k][0] - 0.1 || n.point[0] > boxes[k][2] + 0.1 || n.point[1] < boxes[k][1] - 0.1 || n.point[1] > boxes[k][3] + 0.1) return;
        for (const r of rs) r.forEach(([ax, az], i) => {
          const [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
          if (l2 < 0.01) return;
          const t = Math.max(0, Math.min(1, ((n.point[0] - ax) * dx + (n.point[1] - az) * dz) / l2)), m = Math.hypot(ax + t * dx - n.point[0], az + t * dz - n.point[1]);
          if (m < edge - 1e-3) edge = m, rot = Math.atan2(-dz, dx), px = ax + t * dx, pz = az + t * dz;
        });
      });
      const c = Math.cos(rot), s = Math.sin(rot);
      const floorAt = (u: number) => [1, -1].every((k) => at([px + u * c + k * HAIR * s, pz - u * s + k * HAIR * c]).length);
      let wide = 0;
      if (floorAt(0)) for (const k of [1, -1]) for (let u = STEP; u < 3 && floorAt(k * u); u += STEP) wide += STEP;
      const kind = n.rot != null ? "leaf" : wide > OPEN_W ? "open" : wide >= 0.5 ? "refused" : "guess";
      say(`door: ${kind}`);

      const o = cut.get(n.id);
      if (o && !raster) {
        // plan wall standing where the opening is cut
        let gone = 0, third = 0;
        const ends = new Set([0.3, -0.3].flatMap((k) => at([o.x + k * Math.sin(o.rot), o.z + k * Math.cos(o.rot)])));
        for (let i = 0; i < seg.length; i += 4) {
          const [ax, az, bx, bz] = seg.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az);
          if (Math.hypot(ax - o.x, az - o.z) > l + 1.5) continue;
          const lost = l * (1 - runs([o], ax, az, bx - ax, bz - az).reduce((t, [p, q]) => t + q - p, 0));
          if (lost < 0.02) continue;
          if (spaces[owner[i / 4]].kind !== "elevator") gone += lost;
          if (!ends.has(owner[i / 4])) third += lost;
        }
        if (gone > 0.05) say(`${kind}: cuts the plan's wall`, gone);
        if (third > 0.05) say(`${kind}: cuts a third space's wall`, third);
        if (ends.size < 2) say(`${kind}: leads into no space`);
        if (n.rot != null) {
          if (wide > OPEN_W + 0.1) say("leaf: in open floor", wide);
          else if (Math.abs(wide - (n.w ?? 0)) > 0.12) say("leaf: opening is not as wide as its frame", wide - (n.w ?? 0));
          const turn = Math.abs(Math.sin(n.rot - rot));
          if (turn > 0.05) say("leaf: off the wall line", turn);
          if (o.half * 2 > (n.w ?? 0) + 0.02) say("leaf: wider than the opening", o.half * 2 - (n.w ?? 0));
        }
      }
      // walk through it with Explore's collision
      const dir = n.rot ?? o?.rot ?? rot, sx = Math.sin(dir), sz = Math.cos(dir), [cx, cz] = o ? [o.x, o.z] : n.point;
      const pass = [0.35, -0.35].some((k) => {
        const p = world.move(cx + k * sx, cz + k * sz, -2 * k * sx, -2 * k * sz);
        return ((p.x - cx) * sx + (p.z - cz) * sz) * -Math.sign(k) > 0.2;
      });
      if (!pass) say(`${kind}: blocked`);
      else links.get(n)!.forEach((p) => root.set(top(p), top(n)));
    }
    const groups = new Map<NavNode, number>();
    for (const n of nodes) groups.set(top(n), (groups.get(top(n)) ?? 0) + 1);
    const main = [...groups].sort((p, q) => q[1] - p[1])[0]?.[0];
    for (const n of nodes) if ((n.kind === "space" || n.kind === "stair" || n.kind === "elevator") && top(n) !== main)
      found.push({ b, f: floor.id, id: n.id, at: n.point, what: (raster ? "scan: " : "") + (!links.get(n)!.length ? "space: no link in the graph" : /[VU]$/.test(label.get(n.id) ?? "V") ? "shaft: no way in" : `${n.kind}: no way in`) });
  }
}

const whats = [...new Set(found.map((r) => r.what))].sort();
const count = (rows: Finding[]) => whats.map((w) => rows.filter((r) => r.what === w).length);
console.log(whats.map((w, i) => `${i + 1}. ${w}`).join("\n"));
console.log(["building", ...whats.map((_, i) => i + 1)].map((v) => String(v).padStart(8)).join(""));
for (const b of Object.keys(doorsOf)) console.log([b, ...count(found.filter((r) => r.b === b))].map((v) => String(v).padStart(8)).join(""));
console.log(["all", ...count(found)].map((v) => String(v).padStart(8)).join(""));
writeFileSync(OUT, JSON.stringify(found));
