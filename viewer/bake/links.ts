// Every link between two buildings: what stands there, how wide, how far apart the plans are, how much higher the second floor is and
// how that is climbed, and whether one can walk through, both ways. `--write` also puts the ways in data/doors.json and writes
// data/party_walls.json, as bake.ts does, for a change in classify.ts or data/links_manual.json.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Door } from "../src/explore/doors.ts";
import { leadsBack } from "../src/explore/doors.ts";
import { ROOT } from "./groundFit.ts";
import { findWays, partyWalls, plans } from "./linkPlans.ts";
import { walker } from "./linkWalk.ts";
import { scanWalls } from "./scanWalls.ts";

const file = (name: string) => ROOT + "data/" + name;
const write = (name: string, v: unknown) => { rmSync(file(name), { force: true }); writeFileSync(file(name), JSON.stringify(v)); }; // a worktree's link to the main checkout's file is replaced
const doors: Door[] = JSON.parse(readFileSync(file("doors.json"), "utf8")).map(({ way: _, ...d }: Door) => d), p = plans();
findWays(p, doors);
const walk = walker(p, doors), counts: Record<string, number> = {}, seen = new Set<Door>();
let stopped = 0;
console.log("link".padEnd(22), "kind".padEnd(6), "wide m".padEnd(12), "gap m".padEnd(11), "step m", " slope".padEnd(18), "walk");
for (const d of doors) {
  if (!d.to || seen.has(d)) continue;
  const back = doors.find((o) => leadsBack(d, o))!, w = d.way, kind = w?.kind ?? "none";
  seen.add(back);
  counts[kind] = (counts[kind] ?? 0) + 1;
  const stop = !w || kind === "shut" ? "shut doors" : [walk(d), walk(back)].map((r, i) => r && `${i ? "back" : "there"}: ${r}`).filter(Boolean).join("; ");
  if (stop && kind !== "shut") stopped++;
  const list = (v: (r: NonNullable<typeof w>["stretches"][number]) => number) => w?.stretches.map((r) => v(r).toFixed(1)).join(" ") ?? "";
  console.log(`${d.floor} - ${d.to}`.padEnd(22), kind.padEnd(6), list((r) => r.t[1] - r.t[0]).padEnd(12), list((r) => r.far - r.near).padEnd(11), (w?.step.toFixed(1) ?? "").padStart(6),
    (w?.grade ? ` surveyed in ${(w.grade.on === "here" ? d.floor : d.to).split("/")[0]}` : w?.slope ? ` ${w.slope.steps ? "steps" : "ramp"} ${w.slope.length.toFixed(1)} m in ${(w.slope.on === "here" ? d.floor : d.to).split("/")[0]}` : "").padEnd(18), stop || "ok");
}
console.log(Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(", "), "-", stopped, "cannot be walked through");
if (process.argv.includes("--write")) write("doors.json", doors), write("party_walls.json", { ...partyWalls(p), ...scanWalls(p, doors) });
