import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import { segDist } from "./osmGround.ts";
import { campusLife, streetLife, type LifeScene } from "./streetLife.ts";

const square = (x: number, z: number, s: number): Point[] => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
const scene = (o: Partial<LifeScene> = {}): LifeScene => ({
  grounds: square(-300, -300, 600), buildings: [square(10, 10, 40)], keepOut: [], plazas: [square(-100, -100, 60)],
  ways: [{ line: [[-200, 0], [200, 0]], half: 1.25, kind: "path", walk: true }, { line: [[-200, 100], [200, 100]], half: 3, kind: "road", walk: false }],
  doors: [[-70, -99]], trees: [], mapped: { bench: [5, 5, 1.5], picnic_table: [100, 40, 0, 106, 40, 0, 112, 40, 0] },
  seating: [[60, 60]], atms: [[-20, 30], [20, 20]], vending: [[0, -30]], ...o,
});
const spots = (v: number[] = []) => Array.from({ length: v.length / 3 }, (_, i): Point => [v[3 * i], v[3 * i + 1]]);

test("deterministic", () => assert.deepEqual(streetLife(scene()), streetLife(scene())));

test("anchored things appear; an ATM mapped inside a building does not", () => {
  const out = streetLife(scene());
  assert.equal(out.cafe_table.length / 3, 4);
  assert.deepEqual(out.atm.slice(0, 2), [-20, 30]);
  assert.equal(out.atm.length, 3);
  assert.equal(out.vending.length, 3);
  assert.ok(out.planter.length && out.person_walking.length && out.person_standing.length);
});

test("nothing without anchors", () => assert.deepEqual(streetLife(scene({ ways: [], plazas: [], mapped: {}, seating: [], atms: [], vending: [] })), {}));

test("outdoors, off doors and roads, never on a walkway's centre line", () => {
  const s = scene(), out = streetLife(s);
  for (const [kind, v] of Object.entries(out))
    for (const p of spots(v)) {
      if (kind === "person_sitting") continue;
      const at = `${kind} at ${p}`;
      assert.ok(!s.buildings.some((b) => inside(p, b)), at);
      assert.ok(s.doors.every((d) => Math.hypot(p[0] - d[0], p[1] - d[1]) >= 4), at);
      assert.ok(segDist(p, [[-200, 100], [200, 100], 0]) > 3, at);
      assert.ok(segDist(p, [[-200, 0], [200, 0], 0]) >= (kind === "person_walking" ? 0.75 : 1.25), at);
    }
});

test("a sitter takes the bench's own place and turn", () => {
  const benches = Array.from({ length: 20 }, (_, i) => [-150 + 7 * i, -20, 1.5]).flat();
  const sit = streetLife(scene({ mapped: { bench: benches } })).person_sitting;
  assert.ok(sit.length > 0 && sit.length < benches.length);
  for (let i = 0; i < sit.length; i += 3) assert.ok(benches.join().includes(sit.slice(i, i + 3).join()));
});

test("another site gets its own walkers and leaves the main campus's as they were", () => {
  const far: LifeScene["ways"][number] = { line: [[1000, 0], [1600, 0]], half: 1.25, kind: "path", walk: true };
  const s = scene({ ways: [...scene().ways, far] });
  const alone = streetLife(s).person_walking, both = campusLife({ ...s, sites: [square(1000, -50, 600)] }).person_walking;
  assert.deepEqual(both.slice(0, alone.length), alone);
  const there = spots(both.slice(alone.length));
  assert.ok(there.length > 0 && there.length <= 12);
  assert.ok(there.every(([x]) => x >= 1000));
});
