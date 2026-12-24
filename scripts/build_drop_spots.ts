#!/usr/bin/env node
// The outdoor spots "Where am I?" drops a player at -> data/drop_spots.json, chosen by viewer/src/explore/game/fair.ts from the walkways of
// data/graph/campus.json, the ground of data/bin/footing.bin, data/doors.json and the building models.
// A new list changes what every shared game link gives, so run it only when game.test.ts says a spot went bad.
// Usage: node scripts/build_drop_spots.ts   (after build_graph.py and, in viewer/, npm run bake)
import { writeFileSync } from "node:fs";
import { read, ROOT } from "../viewer/bake/groundFit.ts";
import { soil, walls } from "../viewer/bake/walkedGround.ts";
import { facing, mainOnes, unfair, walkways } from "../viewer/src/explore/game/fair.ts";

const APART = 28; // m between spots
const world = walls(), ground = soil(), doors = read("data/doors.json").filter((d: { to?: string }) => !d.to);
const known = mainOnes(read("data/layout.json").buildings);

const why: Record<string, number> = {}, spots: number[][] = [];
for (const p of walkways(read("data/graph/campus.json")).sort((a, b) => a.x - b.x || a.z - b.z)) {
  if (spots.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < APART)) continue;
  const bad = unfair(world, ground, known, p);
  if (bad) { why[bad] = (why[bad] ?? 0) + 1; continue; }
  spots.push([p.x, p.z, Math.round(facing(world.grid, known, p, doors).bearing * 100) / 100]);
}
writeFileSync(ROOT + "data/drop_spots.json", `{"formatVersion":1,"note":"x, z in world metres and the compass bearing to look along, radians; scripts/build_drop_spots.ts","spots":[\n${spots.map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`);
console.log(`${spots.length} spots; left out: ${JSON.stringify(why)}`);
