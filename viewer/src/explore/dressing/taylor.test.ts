import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Built, BuiltFloor } from "../../campus/scene";
import { inside } from "../../geometry.ts";
import { Parts } from "../hall/parts.ts";
import type { Tall } from "../indoor/tallData.ts";
import { storey } from "../stairs/storey.ts";
import { well } from "../stairs/wells.ts";
import { dress, type P } from "./dressing.ts";
import { FLOOR, taylor, VOID } from "./taylor.ts";
import { PODS, w } from "./taylorPods.ts";
import { AMPHITHEATRE, MAIN, MAIN_SPACE, WEST, WEST_SPACE } from "./taylorStairs.ts";

// data/props.json TI/F01: stairs, the lift and the entrances, then doors of rooms on the atrium (world metres).
const POINTS: P[] = [[-92.25, -132.18], [-100, -117.72], [-82.62, -140.08], [-72.2, -138.69], [-112.31, -115.7],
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

test("the main stair is climbed east, the way it is drawn", () => {
  const plan = JSON.parse(readFileSync(new URL("../../../../data/TI.json", import.meta.url), "utf8")).floors.find((f: { id: string }) => f.id === "TI/F01");
  assert.equal(plan.spaces.find((s: { id: string }) => s.id === MAIN_SPACE)?.label, "132Y", "bake.ts finds it by this space");
  const { line } = well(MAIN, "TI/F01", "TI/F02", 4);
  const near = ([x, , z]: number[], p: P) => Math.hypot(x - p[0], z - p[1]) < 0.2;
  assert.ok(near(line[1], w(3.4, 18.25)) && near(line.at(-2)!, w(13.64, 18.25)), JSON.stringify(line));
});

test("the west stair leads to the deck of the amphitheatre, and its tiers are climbed from there", () => {
  const plan = JSON.parse(readFileSync(new URL("../../../../data/TI.json", import.meta.url), "utf8")).floors.find((f: { id: string }) => f.id === "TI/F01");
  assert.equal(plan.spaces.find((s: { id: string }) => s.id === WEST_SPACE)?.label, "138Y", "bake.ts finds it by this space");
  const all = [well(WEST, "TI/F01", "TI/F02", 4)], id = "TI/F02", on = storey(all, id, taylor.ground![id], taylor.openings![id]);
  /** Height above floor 01 after a walk from y along the line between two (u, n) spots; null where the way is shut. */
  const walk = (y: number, [u0, n0]: P, [u1, n1]: P) => {
    let h: number | null = y - 4;
    for (let k = 0; k <= 100 && h != null; k++) h = on.ground(...w(u0 + (u1 - u0) * k / 100, n0 + (n1 - n0) * k / 100), h);
    return h == null ? null : Math.round((h + 4) * 10) / 10;
  };
  assert.equal(walk(1.5, [-7.2, 9.3], [-10.8, 9.3]), 2.9); // up the flight to the deck
  assert.equal(walk(2.9, [-10.8, 9.3], [-10.8, 14]), 2.9);
  assert.equal(walk(2.9, [-10.8, 14], [-7, 14.9]), 2.9); // along the deck, which ends at the open stair
  assert.equal(walk(2.9, [-7, 12], [-7, 9.5]), null);
  assert.equal(walk(2.9, [-10.8, 14], [-22, 14]), 5.9); // up the ten tiers
  assert.equal(walk(2.9, [-10.8, 9.3], [-15, 9.3]), 4.1); // and up the aisle beside them
  assert.equal(on.ground(...w(0, 9.3), 0), 0); // the bridge is a floor as any other
});

test("obstacles do not overlap each other or the storefront glass", () => {
  const list = taylor.obstacles(0);
  assert.ok(list.length > 3);
  list.forEach((a, i) => {
    assert.ok(!near(a, STOREFRONT, 0.3), `obstacle ${i} touches the glass line`);
    list.slice(i + 1).forEach((b, j) => assert.ok(!overlap(a, b), `obstacles ${i} and ${i + j + 1} overlap`));
  });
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

test("the ceiling cut over the west lobby stays inside the floor, or none is cut and it lies on the deck", () => {
  const lobby = taylor.spaces!([]).find((s) => s.rings[0] === AMPHITHEATRE)!.cut[0], floor = FLOOR.map(([u, n]) => w(u, n));
  assert.ok(inside(w(-8, 12), lobby));
  for (const p of lobby) assert.ok(inside(p, floor), `${p}`);
});

test("floor 02 opens for the stepped seating: its rim ends the outer walls, and the corridor wall beside it stays", () => {
  const corridor = [...w(-18.1, 17.31), ...w(-11, 17.31)], shell = [...w(-40, 0), ...w(40, 0)];
  const f = { id: "TI/F02", walls: Float32Array.from([...corridor, ...shell]), shell: 4 } as BuiltFloor;
  const d = dress({ id: "TI", floors: [f] } as Built, f, [])!, walls = d.shown.walls!;
  assert.equal(d.shown.shell, 4);
  assert.deepEqual([...walls.subarray(0, 8)], [...Float32Array.from([...corridor, ...shell])]);
  assert.equal(walls.length, 8 + 4 * AMPHITHEATRE.length);
  AMPHITHEATRE.forEach((p, i) => assert.ok(Math.hypot(walls[8 + 4 * i] - p[0], walls[9 + 4 * i] - p[1]) < 1e-4));
  for (const i of [8, 12, 16, 20]) assert.ok(d.glazed(i), "no facade on the rim");
});

test("the pods have no doors on floor 02 only", () => {
  for (const { neck: [u0, u1, n0, n1] } of PODS) {
    const p = w((u0 + u1) / 2, (n0 + n1) / 2);
    assert.ok(taylor.replaces!(...p, 4));
    if (n0 < 16) assert.ok(!taylor.replaces!(...p, 0)); // 232A's neck lies over stair 132Y
  }
  assert.ok(taylor.spaces!([]).some((s) => !s.rings.length && s.floor === "TI/F02" && s.cut.length === PODS.length), "no lids over the pods");
});

test("each floor's drawing stays under the triangle budget", () => {
  for (const level of [0, 2, 4]) {
    const solid = new Parts(), glass = new Parts();
    taylor.draw(solid, glass, level, () => [], true);
    assert.ok((solid.pos.length + glass.pos.length) / 9 < 60000, `level ${level}`);
  }
});
