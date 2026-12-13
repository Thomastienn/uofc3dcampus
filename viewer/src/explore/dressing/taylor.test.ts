import assert from "node:assert/strict";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import { Parts } from "../hall/parts.ts";
import type { Tall } from "../indoor/tallData.ts";
import type { P } from "./dressing.ts";
import { taylor, VOID } from "./taylor.ts";
import { w } from "./taylorPods.ts";

// data/props.json TI/F01: stairs, the lift and the entrances, then doors of rooms on the atrium (world metres).
const POINTS: P[] = [[-92.25, -132.18], [-100, -117.72], [-82.62, -140.08], [-80, -138], [-76.2, -131.69], [-76.56, -129.43], [-72.94, -134.81],
  [-105.3, -124.77], [-104.4, -125.31], [-105.02, -119.15], [-104.52, -118.31], [-98.76, -114.67], [-97.05, -115.69], [-100.71, -113.48],
  [-91.69, -117.42], [-90.59, -114.99], [-78.41, -122.32], [-80.06, -124.48], [-79.41, -134.55], [-78.91, -133.71]];
// props.json TI/F02 doors beside the amphitheatre and the bridge, as (u, n) of the spine frame (taylorPods.ts)
const DOORS_F02: P[] = [[-19, 17.16], [-3.53, 17.26], [-0.45, 8.58], [-1.81, 6.01]].map(([u, n]) => w(u, n));
const STOREFRONT: P[] = [w(-18.83, 8.6), w(-18.83, 16.6)];

const edges = (r: P[]) => r.map((a, i): [P, P] => [a, r[(i + 1) % r.length]]);
const side = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = ([a, b]: [P, P], [c, d]: [P, P]) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
const overlap = (a: P[], b: P[]) => a.some((p) => inside(p, b)) || b.some((p) => inside(p, a)) || edges(a).some((e) => edges(b).some((f) => cross(e, f)));
const near = (r: P[], [a, b]: P[], gap: number) => edges(r).some(([p, q]) => cross([p, q], [a, b])) || r.some(([x, z]) => {
  const k = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
  return Math.hypot(a[0] + k * (b[0] - a[0]) - x, a[1] + k * (b[1] - a[1]) - z) < gap;
});

test("no obstacle covers a stair, lift, entrance or door", () => {
  for (const level of [0, 4]) for (const o of taylor.obstacles(level)) {
    for (const p of level ? DOORS_F02 : POINTS) assert.ok(!inside(p, o), `level ${level} obstacle covers ${p}`);
  }
});

test("obstacles do not overlap each other or the storefront glass", () => {
  const list = taylor.obstacles(0);
  assert.ok(list.length > 3);
  list.forEach((a, i) => {
    assert.ok(!near(a, STOREFRONT, 0.3), `obstacle ${i} touches the glass line`);
    list.slice(i + 1).forEach((b, j) => assert.ok(!overlap(a, b), `obstacles ${i} and ${i + j + 1} overlap`));
  });
  assert.equal(taylor.obstacles(4).length, 1); // the amphitheatre 238 on floor 02
});

test("the atrium void replaces the script's middle part and keeps the forum's space", () => {
  const ring = (z: number): Tall["rings"][number] => [[-90, z], [-85, z], [-85, z + 5]];
  const old: Tall = { floor: "TI/F01", top: 12, rings: [ring(-130)], cut: [ring(-130)], edges: {} };
  const forum: Tall = { floor: "TI/F01", top: 12, rings: [ring(-110)], cut: [ring(-130), ring(-110)], edges: {} };
  const out = taylor.spaces!([old, forum]);
  assert.ok(out.some((s) => s.rings[0] === VOID));
  assert.ok(!out.includes(old));
  const kept = out.find((s) => s.rings.length && s.rings[0][0][1] === -110)!;
  assert.deepEqual(kept.cut, [ring(-110)]);
});

test("each floor's drawing stays under the triangle budget", () => {
  for (const level of [0, 2, 4]) {
    const solid = new Parts(), glass = new Parts();
    taylor.draw(solid, glass, level);
    assert.ok((solid.pos.length + glass.pos.length) / 9 < 60000, `level ${level}`);
  }
});
