import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import type { Built, BuiltFloor } from "../../campus/scene";
import { partitions } from "../indoor/walking/partitions.ts";
import { HEAD, RIM } from "./childDevelopment.ts";
import { dress, type P } from "./dressing.ts";

const data = (name: string) => JSON.parse(readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8"));

test("the railing's gap is where the plan has the head of stair 100Y, and the rest of the stair is inside the opening", () => {
  const { mpp, origin: [x, z] } = data("layout").buildings.CDC.floors["CDC/F02"];
  const stair = data("CDC").floors.find((f: { id: string }) => f.id === "CDC/F02").spaces.find((s: { open?: true }) => s.open);
  const ring: [number, number][] = stair.polygon.map(([a, b]: number[]) => [x + a * mpp, z + b * mpp]);
  for (const p of [HEAD[0], HEAD.at(-1)!]) assert.ok(ring.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25), `${p}`);
  assert.ok(inside([x + stair.centroid[0] * mpp, z + stair.centroid[1] * mpp], RIM));
});

test("one steps off the head of stair 100Y onto floor 02, and nowhere else over the rim", () => {
  const { mpp, origin: [x, z] } = data("layout").buildings.CDC.floors["CDC/F02"], plan = data("CDC").floors.find((f: { id: string }) => f.id === "CDC/F02");
  const ids = plan.features.filter((f: { kind: string }) => f.kind === "floor_outline").flatMap((f: { shapeIds: string[] }) => f.shapeIds), walls: number[] = [];
  for (const p of plan.primitives.filter((p: { id: string }) => ids.includes(p.id))) {
    let last: P | null = null;
    for (const [op, ...at] of p.commands) {
      const to: P | null = op === "Z" ? null : [x + at.at(-2) * mpp, z + at.at(-1) * mpp];
      if (to && last && op !== "M") walls.push(...last, ...to);
      last = to;
    }
  }
  const floor = { id: "CDC/F02", walls: Float32Array.from(walls), shell: 0 } as unknown as BuiltFloor;
  const over = (f: BuiltFloor, a: P, b: P) => { const p = partitions(f, []).world.move(...a, b[0] - a[0], b[1] - a[1]); return Math.hypot(p.x - b[0], p.z - b[1]) < 0.1; };
  const { shown } = dress({ id: "CDC", floors: [floor] } as unknown as Built, floor, [])!, head: [P, P] = [[-946.4, 373.6], [-946.4, 371.8]];
  assert.equal(over(floor, ...head), false, "the plan's outline is in the way");
  assert.equal(over(shown, ...head), true);
  assert.equal(over(shown, [-943.5, 374], [-943.5, 372]), false, "the rail holds");
});
