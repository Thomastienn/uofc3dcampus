import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import { HEAD, RIM } from "./childDevelopment.ts";

const data = (name: string) => JSON.parse(readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8"));

test("the railing's gap is where the plan has the head of stair 100Y, and the rest of the stair is inside the opening", () => {
  const { mpp, origin: [x, z] } = data("layout").buildings.CDC.floors["CDC/F02"];
  const stair = data("CDC").floors.find((f: { id: string }) => f.id === "CDC/F02").spaces.find((s: { open?: true }) => s.open);
  const ring: [number, number][] = stair.polygon.map(([a, b]: number[]) => [x + a * mpp, z + b * mpp]);
  for (const p of [HEAD[0], HEAD.at(-1)!]) assert.ok(ring.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25), `${p}`);
  assert.ok(inside([x + stair.centroid[0] * mpp, z + stair.centroid[1] * mpp], RIM));
});
