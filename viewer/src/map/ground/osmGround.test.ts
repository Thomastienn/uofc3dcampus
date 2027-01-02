import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import type { Amenities } from "../places/amenities.ts";
import { bakeOsmGround, lineWidth, MAP_KINDS, marks, park, project, ribbon, sitesNow, withSites, type Site } from "./osmGround.ts";
import { LAND, terrain } from "./terrain.ts";

test("project puts the layout origin at 0,0 with x east and z south", () => {
  assert.deepEqual(project([51.078, -114.13]).map((v) => v + 0), [0, 0]); // + 0: -0 to 0
  const [x, z] = project([51.079, -114.129]); // north-east of the origin
  assert.ok(x > 60 && x < 80 && z < -100 && z > -120);
});

test("ribbon covers a segment with one quad and rounds both ends", () => {
  const r = ribbon([[0, 0], [10, 0]], 4);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0].map(([x, z]) => [x, Math.abs(z)]), [[0, 2], [10, 2], [10, 2], [0, 2]]);
});

test("where the surface changes both ways end straight, whichever is drawn last: no round end shows over the other's stretch", () => {
  const way = (surface: string, a: number, b: number) => ({ kind: "road" as const, highway: "residential", line: [[51.078, a], [51.078, b]], tags: { surface } });
  const west = way("paving_stones", -114.131, -114.13), east = way("asphalt", -114.13, -114.129);
  for (const lines of [[west, east], [east, west]]) {
    const { fillPos: p, fillCol: c } = bakeOsmGround({ areas: [], trees: [], stops: [], stations: [], trainStops: [], lots: [], lines }).fills;
    /** The colour on top at (x, 0.2): the last drawn there, all lie at one height. */
    const at = (x: number) => { const k = Array.from({ length: p.length / 9 }, (_, i) => p.length - 9 * (i + 1)).find((k) => inside([x, 0.2], [0, 3, 6].map((o): [number, number] => [p[k + o], p[k + o + 2]])))!; return c.slice(k, k + 3); };
    assert.deepEqual([at(-1), at(1)], [at(-30), at(30)]);
    assert.notDeepEqual(at(-1), at(1));
  }
});

test("a canopy above a path does not plant a trunk in it, while a nearby tree remains", () => {
  const { trees } = bakeOsmGround({
    areas: [], trees: [], stops: [], stations: [], trainStops: [], lots: [],
    lines: [{ kind: "path", highway: "footway", line: [[51.078, -114.131], [51.078, -114.129]] }],
    lidar: [[51.078, -114.13, 10, "b"], [51.0781, -114.13, 13, "b"]],
  });
  assert.equal(trees.length, 4);
  assert.equal(trees[2], 13);
});

test("bakeOsmGround: what stands upright comes in a batch of its own, and a tree mapped on a road moves beside it", () => {
  const { fills, upright, trees } = bakeOsmGround({
    areas: [{ kind: "grass", rings: [[[51.078, -114.13], [51.078, -114.1299], [51.0781, -114.1299], [51.078, -114.13]]] }],
    lines: [{ kind: "road", highway: "service", line: [[51.078, -114.13], [51.078, -114.129]] }],
    trees: [{ at: [51.078, -114.13], tags: {} }],
    stops: [], stations: [], trainStops: [], lots: [],
  });
  assert.ok([fills, upright].every((b) => b.fillPos.length > 0));
  assert.equal(trees.length, 4);
  assert.ok(Math.abs(trees[1]) > 2.25 || trees[0] < -2.25, `on the 4.5 m road: ${trees}`);
});

test("park fills a lot with cars inside it, off the road through it, and skips bike-rack sized lots", () => {
  const rect = (w: number, h: number): [number, number][] => [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
  const all = park([rect(60, 40)]);
  assert.ok(all.length / 3 > 40);
  const cars = park([rect(60, 40)], [[[30, -5], [30, 45], 3]]);
  assert.ok(cars.length > 0 && cars.length < all.length);
  for (let i = 0; i < cars.length; i += 3) {
    const [x, z] = [cars[i], cars[i + 1]];
    assert.ok(x > 0 && x < 60 && z > 0 && z < 40);
    assert.ok(Math.abs(x - 30) > 3);
  }
  assert.deepEqual(park([rect(10, 10)]), []);
});

test("park puts a plug post every second stall on each double row's head line, none in a small lot", () => {
  const rect = (w: number, h: number): [number, number][] => [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
  const plugs: number[] = [];
  park([rect(60, 40)], [], plugs);
  assert.equal(plugs.length / 3, 22); // 22 stalls a row, two double rows (the third does not fit)
  for (let i = 0; i < plugs.length; i += 3) {
    assert.ok([5.5, 23.5].includes(plugs[i + 1]), `head line ${plugs[i + 1]}`);
    const k = (plugs[i] - 2.7) / 5.4;
    assert.ok(Math.abs(k - Math.round(k)) < 1e-6, `stall line ${plugs[i]}`);
  }
  const beside: number[] = []; // a road along the first head line: no post in it, the other row's stay
  park([rect(60, 40)], [[[0, 5.5], [60, 5.5], 2]], beside);
  assert.ok(beside.length > 0);
  for (let i = 1; i < beside.length; i += 3) assert.ok(Math.abs(beside[i] - 5.5) > 2, `${beside[i]}`);
  const small: number[] = [];
  park([rect(30, 30)], [], small);
  assert.deepEqual(small, []);
});

test("marks puts one train per station on the nearest track and shortens names", () => {
  const [lat, lon] = [51.078, -114.13];
  const m = marks({
    areas: [], lines: [], trees: [],
    stops: [{ at: [lat, lon], name: null, ref: "5697", routes: "9;20", shelter: true, bench: true },
      { at: [lat, lon], name: "Unversity of Calgary Bus Terminal", ref: null, routes: null, shelter: false, bench: false }],
    stations: [{ at: [lat, lon], name: "University" }, { at: [lat + 0.01, lon], name: "Far" }],
    trainStops: [{ at: [lat, lon + 0.0001], name: "University" }],
    lots: [{ at: [lat, lon], name: "University of Calgary Lot 10" }],
  }, [], [[[-50, 3], [50, 3], 1.5]]);
  assert.equal(m.trains.length, 1); // "Far" has no track within 40 m
  assert.ok(Math.abs(m.trains[0].z - 3) < 0.05 && m.trains[0].turn === 0); // on the east-west track, local +x east
  assert.deepEqual([m.stations[0].name, m.lots[0].name, m.stops[0].name, m.stops[0].routes], ["University station", "Lot 10", "Bus stop", "9, 20"]);
  assert.equal(m.stops[1].name, "University of Calgary Bus Terminal"); // OSM typo
});

test("line width: tagged width, else lanes x 3.5 m + 1 m; one-way carriageways narrow so divided roads keep their medians", () => {
  const road = (highway: string, t: { oneway?: boolean; lanes?: number; width?: number } = {}) => ({ kind: "road" as const, highway, ...t });
  assert.equal(lineWidth(road("trunk", { oneway: true, lanes: 3 })), 11.5);
  assert.equal(lineWidth(road("trunk", { oneway: true })), 8); // untagged: two lanes
  assert.equal(lineWidth(road("trunk_link", { oneway: true })), 4.5); // links: one
  assert.equal(lineWidth(road("secondary", { oneway: true, width: 9.2 })), 9.2);
  assert.equal(lineWidth(road("secondary")), 11); // two-way: the class width...
  assert.equal(lineWidth(road("residential", { lanes: 2 })), 8); // ...or wider with lanes
  assert.equal(lineWidth(road("tertiary", { lanes: 2 })), 9); // the lanes tag leaves out parking lanes
  assert.equal(lineWidth({ kind: "path", highway: "footway", lanes: 4 }), 2.5); // paths keep theirs
  assert.equal(lineWidth({ kind: "path", highway: "steps" }), 2);
  assert.equal(lineWidth({ kind: "path", highway: "path", tags: { path: "desire" } }), 1);
});

test("surface and width tags show: a dirt path in its own colour, as wide as tagged", () => {
  const bare = { areas: [], trees: [], stops: [], stations: [], trainStops: [], lots: [] };
  const draw = (tags: Record<string, string>, width?: number) =>
    bakeOsmGround({ ...bare, lines: [{ kind: "path", highway: "path", line: [[51.078, -114.131], [51.078, -114.129]], tags, width }] }).fills;
  assert.notDeepEqual(draw({ surface: "dirt" }).fillCol.slice(0, 3), draw({}).fillCol.slice(0, 3));
  assert.deepEqual(draw({ surface: "never seen" }).fillCol, draw({}).fillCol);
  const deep = (b: { fillPos: number[] }) => { const z = b.fillPos.filter((_, i) => i % 3 === 2); return Math.max(...z) - Math.min(...z); };
  assert.ok(Math.abs(deep(draw({}, 1)) - 1) < 0.01 && deep(draw({})) > 2.4);
});

test("every map fill lies between the bare land and the ground floors, a path within a step of its door", () => {
  for (const [kind, { y }] of Object.entries(MAP_KINDS)) assert.ok(y > LAND && y < 0, kind);
  assert.ok(MAP_KINDS.path.y > -0.1);
});

test("each prop and stop stands on the surface under it", () => {
  const at = [51.078, -114.13], ring = [[51.0775, -114.131], [51.0775, -114.129], [51.0785, -114.129], [51.0785, -114.131]];
  const doc = { areas: [{ kind: "plaza", rings: [ring] }], lines: [], trees: [], stops: [{ at }], stations: [], trainStops: [], lots: [],
    props: [{ kind: "bench", at, dir: 0 }] } as unknown as Parameters<typeof bakeOsmGround>[0];
  const { props, propY, marks } = bakeOsmGround(doc);
  assert.equal(propY.bench.length, props.bench.length / 3);
  assert.equal(propY.bench[0], MAP_KINDS.plaza.y);
  assert.equal(marks.stops[0].y, MAP_KINDS.plaza.y);
});

test("a building site is bare earth over the path it took, and nothing old stands in it", () => {
  const box = (a: number, b: number) => [[51.0775, a], [51.0775, b], [51.0785, b], [51.0785, a]];
  const lot = [[51.0776, -114.1318], [51.0776, -114.1282], [51.0784, -114.1282], [51.0784, -114.1318]];
  const doc = { areas: [{ kind: "parking" as const, rings: [lot] }], lines: [{ kind: "path" as const, highway: "footway", line: [[51.078, -114.132], [51.078, -114.128]] }],
    trees: [], stops: [], stations: [], trainStops: [], lots: [], props: [{ kind: "lamp", at: [51.0782, -114.1305], dir: 0 }], lidar: [[51.0783, -114.1305, 9, "b"], [51.0783, -114.1285, 9, "b"], [51.0783, -114.1295, 9, "b"]] as [number, number, number, string][] };
  const old = bakeOsmGround(doc), now = bakeOsmGround(withSites(doc, [{ earth: [box(-114.131, -114.13)], felled: [box(-114.13, -114.129)] }]));
  const [x0, x1, x2] = [-114.131, -114.13, -114.129].map((lon) => project([51.078, lon])[0]), within = (a: number[], n: number, to: number) => a.filter((v, i) => i % n === 0 && v > x0 && v < to).length;
  assert.ok(within(old.cars, 3, x2) > 0 && within(old.trees, 4, x2) === 2);
  assert.deepEqual([within(now.cars, 3, x2), within(now.trees, 4, x2), now.trees.length / 4], [0, 0, 1]);
  assert.ok(now.cars.length > 0);
  assert.equal(old.props.lamp!.length - now.props.lamp!.length, 3); // its one lamp, x z dir; those of details/seen/ are in both
  assert.equal(Math.max(...now.fills.fillPos.filter((_, i, p) => i % 3 === 1 && p[i - 1] >= x0 && p[i - 1] <= x1)), MAP_KINDS.site.y);
});

test("a shrub stands on grass alone, and in no building site", () => {
  const lot = [[51.0776, -114.1302], [51.0776, -114.1298], [51.0784, -114.1298], [51.0784, -114.1302]], site = [[51.0776, -114.1282], [51.0776, -114.1278], [51.0784, -114.1278], [51.0784, -114.1282]];
  const doc = { areas: [{ kind: "parking" as const, rings: [lot] }], lines: [], trees: [], stops: [], stations: [], trainStops: [], lots: [],
    shrubs: [[51.078, -114.13, 1.5], [51.078, -114.129, 1.2], [51.078, -114.128, 1]] as [number, number, number][] };
  const { trees, treeKinds } = bakeOsmGround(withSites(doc, [{ earth: [site] }]));
  assert.deepEqual([trees.length, trees[2], treeKinds[trees[3]]], [4, 1.2, "shrub"]);
});

test("a building site is drawn while the university lists its ground as closed", () => {
  const ring = [[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]], box = (lon: number) => ({ earth: [[[51.07799, lon], [51.07801, lon], [51.078, lon + 0.00001]]] }), here = box(-114.13), there = box(-114.12);
  assert.deepEqual([sitesNow([here, there], [{ ring }]), sitesNow([here, there], [])], [[here], []]);
  const both = { earth: [...here.earth, ...there.earth] }, far = ring.map(([x, z]) => [x + project([51.078, -114.12])[0], z]); // one site, fenced in two pieces
  assert.deepEqual([sitesNow([both], [{ ring }, { ring: far }]), sitesNow([both], [{ ring }])], [[both], []]);
});

test("every building site still closed is on ground at its floor", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
  const land = terrain(read("terrain.json")), sites: (Site & { name: string; roofs: number[][][]; floor?: number })[] = read("worksites_manual.json").sites, { closed = [] }: Amenities = read("amenities.json");
  for (const s of sitesNow(sites, closed)) {
    if (s.floor !== undefined) for (const r of s.roofs) for (const [x, z] of r.map(project)) assert.ok(Math.abs(land.y(x, z) - s.floor) < 0.3, `${s.name}: the ground at ${x}, ${z} is not at its floor, run scripts/fetch_terrain.py`);
  }
});
