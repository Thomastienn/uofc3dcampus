import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavGraph } from "../../../../schema/floorplan";
import { soil, walls } from "../../../bake/walkedGround.ts";
import { halls } from "../places.ts";
import { mainOnes, unfair, walkways } from "./fair.ts";
import { drops, FULL, gameQuery, metres, points, readSeed, ROUNDS } from "./rounds.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const { spots } = read("drop_spots.json") as { spots: number[][] };
const seeds = Array.from({ length: 2000 }, (_, i) => `seed${i}`);

test("the same seed gives the same five spots, another seed others", () => {
  for (const s of ["k3x9qa", "", "Émilie's game"]) assert.deepEqual(drops(s, spots), drops(s, spots));
  assert.equal(new Set(seeds.map((s) => JSON.stringify(drops(s, spots)))).size, seeds.length);
  // a link already sent must go on giving its spots: this fails when the list or the picking changes, so do either only on purpose
  assert.deepEqual(drops("k3x9qa", spots).map(({ x, z, hall }) => hall ?? [x, z]), [[108.79,-306.52],[-62.49,53.44],[270.58,-90.41],"TI",[21.43,-33.89]]);
});

test("the link carries the seed", () => {
  assert.equal(readSeed(gameQuery("k3x9qa")), "k3x9qa");
  assert.equal(readSeed("?whereami"), "");
  assert.equal(readSeed("?place=MS"), null);
});

test("a round loses 2 points a metre and never goes below nothing", () => {
  assert.deepEqual([0, 1, 142, 499, 500, 3000].map(points), [FULL, 998, 716, 2, 0, 0]);
  assert.equal(metres({ x: 0, z: 0 }, { x: 30, z: 40 }), 50);
});

test("every spot of 2000 games is fair: on an open walkway, off the road, clear of the walls, in sight of buildings", { skip: !existsSync(new URL("../../../../data/graph/campus.json", import.meta.url)) && "no data/graph" }, () => {
  const world = walls(), ground = soil(), known = mainOnes(read("layout.json").buildings), ways = walkways(read("graph/campus.json") as NavGraph);
  const checked = new Map<string, string>(), met = new Set<string>();
  for (const seed of seeds) {
    const five = drops(seed, spots);
    assert.equal(five.length, ROUNDS);
    assert.ok(!five[0].hall, "the first is outdoors");
    assert.equal(five.filter((s) => s.hall).length, 1);
    five.forEach((s, i) => five.slice(0, i).forEach((o) => assert.ok(metres(s, o) >= 119, `${seed}: two spots ${metres(s, o)} m apart`)));
    for (const s of five) {
      if (s.hall) { met.add(s.hall); continue; }
      const key = `${s.x},${s.z}`;
      // half the room the list was made with, so a wall moved by a hand's width does not end a link
      if (!checked.has(key)) checked.set(key, ways.some((w) => metres(w, s) === 0) ? unfair(world, ground, known, s, 0.55) : "not on a walkway of the graph");
      assert.equal(checked.get(key), "", `${seed}: ${key} (run scripts/build_drop_spots.ts)`);
    }
  }
  assert.equal(checked.size, spots.length, "every spot gets its turn");
  assert.equal(met.size, Object.keys(halls).length);
});

test("each hall is reached from outdoors with no card door on the way", { skip: !existsSync(new URL("../../../../data/graph/campus.json", import.meta.url)) && "no data/graph" }, () => {
  const campus = read("graph/campus.json") as NavGraph;
  for (const [code, { floor, point }] of Object.entries(halls)) {
    const g = read(`graph/${code}.json`) as NavGraph, next = new Map<string, string[]>(), outdoors = new Set(campus.nodes.map((n) => n.id));
    for (const e of [...g.edges, ...campus.edges]) if (!e.locked && e.kind !== "building_link") {
      next.set(e.from, [...next.get(e.from) ?? [], e.to]);
      next.set(e.to, [...next.get(e.to) ?? [], e.from]);
    }
    const far = (n: { point: readonly number[] }) => Math.hypot(n.point[0] - point.x, n.point[1] - point.z);
    const start = g.nodes.filter((n) => n.floorId === floor).sort((a, b) => far(a) - far(b))[0];
    const seen = new Set([start.id]);
    for (const id of seen) for (const to of next.get(id) ?? []) seen.add(to);
    assert.ok([...seen].some((id) => outdoors.has(id)), code);
  }
});
