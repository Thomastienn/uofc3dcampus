import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { centreOf, clearOf, lanePaint, layout, type Way } from "./lanes.ts";
import { dashes, runs, shift, strip } from "./stripe.ts";

const way = (pts: Point[], tags: Record<string, string> = {}, more: Partial<Way> = {}): Way => ({ id: "", cls: "tertiary", pts, h: 4.5, one: false, tags, ...more });
const east: Point[] = [[0, 0], [100, 0]];
const xs = (rs: Point[][]) => rs.flat().map((p) => p[0]);

test("a shifted line keeps its distance round a corner; right is south of east", () => {
  assert.deepEqual(shift([[0, 0], [10, 0], [10, 10]], 1).map((p) => p.map((v) => Math.round(v * 1e6) / 1e6)), [[0, 1], [9, 1], [9, 10]]);
});

test("runs end where the line may not go, dashes are whole", () => {
  const r = runs(east, ([x]) => x < 30 || x > 40);
  assert.deepEqual(r, [[0, 29.5], [40.5, 100]]);
  assert.deepEqual(dashes([0, 20], [3, 6]), [[0, 3], [9, 12]]);
  assert.equal(strip([[0, 0], [5, 0], [5, 5]], [1, 9], 0.2).length, 2);
});

test("lanes: turns read from each driver's left, the centre line between the two ways", () => {
  const { centre, lines, lanes } = layout({ h: 5.75, one: false, tags: { lanes: "3", "lanes:forward": "1", "lanes:backward": "2", "turn:lanes:backward": "left|" } });
  assert.equal(centre, 1.75); // two of the three lanes run back, on the left
  assert.deepEqual(lanes.map((l) => l.turn), ["", "left", ""]); // the left lane of traffic coming back is next to the centre line
  assert.deepEqual(lines.map((l) => l.off), [-1.75]);
  assert.equal(layout({ h: 4, one: true, tags: {} }).lines.length, 1); // 8 m one way: two lanes
  assert.equal(layout({ h: 5.75, one: false, tags: { lanes: "3" } }).lines.length, 0); // no tag says whose the third is
});

test("which roads have a yellow line", () => {
  const of = (cls: string, tags: Record<string, string> = {}) => centreOf({ id: "", cls, tags, h: 4.5 });
  assert.deepEqual([of("tertiary"), of("unclassified", { lanes: "2" }), of("unclassified"), of("residential"), of("tertiary", { lane_markings: "no" })], ["solid", "solid", "none", "none", "none"]);
});

test("lines stop off a street they meet, run past a driveway and over a road below", () => {
  const cross = (cls: string, tags = {}) => way([[50, -40], [50, 40]], tags, { cls, h: 3.5 });
  const gap = (o: Way) => runs(east, (p, u) => clearOf([main, o], [])(main, p, u)), main = way(east);
  assert.deepEqual(gap(cross("residential")), [[0, 43.5], [56.5, 100]]); // 3.5 m half width + 3 m
  assert.deepEqual(gap(cross("service")), [[0, 100]]);
  assert.deepEqual(gap(cross("motorway", { layer: "-1" })), [[0, 100]]);
  assert.equal(gap(cross("residential", { bridge: "yes" })).length, 2);
});

test("a road cut in two in OSM keeps its line across the cut; a crosswalk breaks it", () => {
  const two = [way([[0, 0], [50, 0]]), way([[50, 0], [100, 0]])], yellow = lanePaint(two, []).filter((m) => m.color === "yellow").map((m) => m.ring);
  assert.equal(Math.min(...xs(yellow)), 0);
  assert.equal(yellow.length, 2);
  assert.ok(xs(yellow).filter((x) => x === 50).length === 4);
  const cut = lanePaint([way(east)], [{ p: [50, 0], u: [1, 0], reach: 2.6, half: 4.5 }]).map((m) => m.ring);
  assert.ok(xs(cut).every((x) => Math.abs(x - 50) > 2.5));
});

test("a turn lane gets its arrow before the junction and a solid line beside it", () => {
  const w = way(east, { lanes: "2", "turn:lanes": "left|" }, { one: true, h: 4 }), white = lanePaint([w], []).map((m) => m.ring);
  const arrow = white.filter((r) => r.every((p) => p[1] < -0.5)); // left lane: north of the middle
  assert.ok(arrow.length >= 3 && xs(arrow).every((x) => (x > 90 && x < 98) || (x > 65 && x < 73)));
  assert.ok(white.some((r) => Math.max(...xs([r])) - Math.min(...xs([r])) > 29)); // the solid stretch
});
