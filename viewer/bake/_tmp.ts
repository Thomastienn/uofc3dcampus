// How good routes are on a nav graph: random room pairs on main campus, routed on Best. Run it before and after a change to
// scripts/build_graph.py or the router; with two graph folders both answer the same pairs.
// Usage: node bake/auditRoutes.ts [graph folder] [older graph folder] [pairs]   (default ../data/graph, 300 pairs, about 5 s each)
import { readdirSync, readFileSync } from "node:fs";
import type { NavGraph, NavNode } from "../../schema/floorplan";
import { merge, navigator } from "../src/route/nav.ts";
import { PRESETS } from "../src/route/prefs.ts"; const BEST = PRESETS.find((p) => p.id === (process.env.P ?? "best"))!.prefs;

const dirs = process.argv.slice(2).filter((a) => !/^\d+$/.test(a)), PAIRS = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 300);
if (!dirs.length) dirs.push(new URL("../../data/graph", import.meta.url).pathname);
const CAMPUS = 900; // m from the map's centre: main campus
const navs = dirs.map((dir) => merge(readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "inputs.json").map((f): NavGraph => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")))));
const at = (n: NavNode) => ({ id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] });

const known = navs.map((nav) => new Set(nav.nodes.map((n) => n.id)));
// rooms of the plans: the other ids are numbered anew in each build
const rooms = navs[0].nodes.filter((n) => n.kind === "space" && /\/s\d+$/.test(n.id) && Math.hypot(...n.point) < CAMPUS && known.every((ids) => ids.has(n.id)));
let seed = 7;
const pick = () => rooms[Math.floor((((seed = (seed * 16807) % 2147483647) - 1) / 2147483646) * rooms.length)];
const pairs = Array.from({ length: PAIRS }, () => [pick(), pick()]);

const found = navs.map((nav) => {
  const find = navigator(nav);
  return pairs.map(([a, b]) => { const t = performance.now(), r = find(at(a), at(b), BEST); return { r, ms: performance.now() - t }; });
});
const both = pairs.flatMap((_, i) => (found.every((f) => f[i].r) ? [i] : [])); // the means are over pairs every graph has a way for
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
console.table(found.map((f, k) => {
  const rs = both.map((i) => f[i].r!), line = both.map((i) => Math.hypot(pairs[i][0].point[0] - pairs[i][1].point[0], pairs[i][0].point[1] - pairs[i][1].point[1]));
  return { graph: dirs[k], "no way": f.filter((x) => !x.r).length, "card door": rs.filter((r) => r.locked.length).length, metres: Math.round(mean(rs.map((r) => r.meters))),
    minutes: +mean(rs.map((r) => (r.meters / 80 + r.seconds / 60))).toFixed(2), "of straight line": +(mean(rs.map((r) => r.meters)) / mean(line)).toFixed(3),
    outside: Math.round(mean(rs.map((r) => r.outside))), "ms, median": +f.map((x) => x.ms).sort((a, b) => a - b)[PAIRS >> 1].toFixed(1) };
}));
if (found[1]) {
  const longer = both.map((i) => ({ from: pairs[i][0].id, to: pairs[i][1].id, metres: Math.round(found[0][i].r!.meters), was: Math.round(found[1][i].r!.meters) })).filter((x) => x.metres > x.was + 20);
  console.log(`${longer.length} walks over 20 m longer than before`), console.table(longer.sort((a, b) => b.metres - b.was - a.metres + a.was).slice(0, 12));
}
