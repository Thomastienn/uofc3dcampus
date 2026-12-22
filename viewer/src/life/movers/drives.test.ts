import assert from "node:assert/strict";
import { test } from "node:test";
import { drives, open } from "./drives.ts";
import type { Road } from "./lines.ts";

test("a lot's way in is the shortest over the service roads, and none from a trunk road", () => {
  // a lot of 40 cars round (60, 80); from the street up one drive, or the long way round; the trunk road is nearer
  const roads: Road[] = [{ hw: "residential", w: 8, pts: [-200, 0, 60, 0, 300, 0] }, { hw: "trunk", w: 12, oneway: 1, pts: [-200, 100, 60, 100, 300, 100] }];
  const service = [[60, 0, 60, 40, 60, 80], [60, 80, 60, 100], [300, 0, 300, 80, 60, 80]];
  const parked = Array.from({ length: 40 }, (_, i) => [50 + (i % 8) * 2.8, 70 + Math.floor(i / 8) * 5, 0]).flat();
  assert.deepEqual(drives(service, roads, parked).map((r) => [r.hw, r.pts]), [["service", [60, 80, 60, 40, 60, 0]]]);
});

test("ways closed to visitors are not open", () => {
  assert.ok(open() && open({ service: "parking_aisle" }) && open({ access: "customers" }));
  assert.ok(!open({ access: "no" }) && !open({ service: "drive-through" }) && !open({ bus: "designated" }));
});
