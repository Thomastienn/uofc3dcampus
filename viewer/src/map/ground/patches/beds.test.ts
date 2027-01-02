import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bakeOsmGround, colorOf, MAP_KINDS, project, type OsmGround } from "../osmGround.ts";
import { SHRUB } from "../planting.ts";
import { BED_AREAS, BED_SHRUBS } from "./beds.ts";
import { resurfaced } from "./surfaces.ts";

const doc: OsmGround = JSON.parse(readFileSync(new URL("../../../../../data/osm_ground.json", import.meta.url), "utf8"));
test("the beds lie under every walk and road, and their shrubs stand on the bed alone", () => {
  for (const k of ["path", "road", "parking", "plaza"] as const) assert.ok(MAP_KINDS.bed.y < MAP_KINDS[k].y, k);
  assert.ok(MAP_KINDS.island.y < MAP_KINDS.path.y);
  const walk: OsmGround = { ...doc, trees: [], areas: BED_AREAS, lidar: [], shrubs: [], props: [], planted: BED_SHRUBS };
  const { trees, treeKinds } = bakeOsmGround(walk), shrub = treeKinds.indexOf(SHRUB), on = (x: number, z: number) => walk.lines.some((l) => l.kind === "path" && !l.crossing && l.line.map(project).some(([a, b], i, p) => i > 0 && near(x, z, p[i - 1], [a, b]) < 0.5));
  assert.ok(trees.filter((v, i) => i % 4 === 3 && v === shrub).length > 1000);
  for (let i = 0; i < trees.length; i += 4) if (trees[i + 3] === shrub) assert.ok(!on(trees[i], trees[i + 1]), `${trees[i]}, ${trees[i + 1]}`);
});
const near = (x: number, z: number, [a, b]: number[], [c, d]: number[]) => {
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
  return Math.hypot(x - a - t * (c - a), z - b - t * (d - b));
};

test("every walk with a surface read off the aerial is in the map's data", () => {
  const before = new Map(doc.lines.map((l) => [l.osm, colorOf(l)]));
  assert.equal(resurfaced(doc.lines).filter((l) => l.kind === "path" && before.get(l.osm) !== colorOf(l)).length, 3);
});
