import assert from "node:assert/strict";
import { test } from "node:test";
import { bakeOsmGround, kerb, lineWidth, MAP_KINDS, marks, park, project, props, ribbon } from "./osmGround.ts";
import { LAND } from "./terrain.ts";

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

test("a canopy above a path does not plant a trunk in it, while a nearby tree remains", () => {
  const { trees } = bakeOsmGround({
    areas: [], trees: [], stops: [], stations: [], trainStops: [], lots: [],
    lines: [{ kind: "path", highway: "footway", line: [[51.078, -114.131], [51.078, -114.129]] }],
    lidar: [[51.078, -114.13, 10, "b"], [51.0781, -114.13, 13, "b"]],
  });
  assert.equal(trees.length, 4);
  assert.equal(trees[2], 13);
});

test("bakeOsmGround splits far features into separate tiles", () => {
  const sq = (lat: number, lon: number) => [[lat, lon], [lat, lon + 1e-4], [lat + 1e-4, lon + 1e-4], [lat, lon]];
  const { tiles, upright, trees } = bakeOsmGround({
    areas: [{ kind: "grass", rings: [sq(51.078, -114.13)] }, { kind: "water", rings: [sq(51.2, -114.13)] }],
    lines: [{ kind: "road", highway: "service", line: [[51.078, -114.13], [51.078, -114.129]] }],
    trees: [{ at: [51.078, -114.13], tags: {} }],
    stops: [], stations: [], trainStops: [], lots: [],
  });
  // the fences stand in a batch of their own
  assert.equal(tiles.length, 2);
  assert.ok([...tiles, upright].every((b) => b.fillPos.length > 0));
  assert.deepEqual(trees.map((v) => v + 0), [0, 0, 0, 0]);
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
  const small: number[] = [];
  park([rect(30, 30)], [], small);
  assert.deepEqual(small, []);
});

test("kerb moves a stop off the road and turns it to face the road", () => {
  const road: [[number, number], [number, number], number] = [[0, 0], [100, 0], 4]; // eastbound, 8 m wide
  const north = kerb([50, -2], [road]); // in the lane, north side
  assert.deepEqual([north.x, north.z], [50, -5.5]);
  assert.ok(Math.abs(Math.cos(north.turn) - 1) < 1e-6); // local +z (front) -> +z, south, towards the road
  const onLine = kerb([50, 0], [road]);
  assert.deepEqual([onLine.x, onLine.z], [50, 5.5]); // right of travel heading east is south
  assert.deepEqual(kerb([50, -60], [road]), { x: 50, z: -60, turn: 0 }); // no road near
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

test("props keep a tagged direction, else step off the nearest path and face it; bollards stay put", () => {
  const at = [51.078, -114.13]; // world 0, 0
  const path: [[number, number], [number, number], number] = [[-50, 2], [50, 2], 1.25]; // east-west path, 2.5 m wide, 2 m south
  const p = props([
    { kind: "bench", at, dir: 90 }, // faces east
    { kind: "bench", at, dir: null },
    { kind: "bollard", at, dir: null },
    { kind: "lamp", at: [51.079, -114.13], dir: null }, // ~111 m north: no path within 15 m
  ], [path]);
  assert.deepEqual(Object.keys(p).sort(), ["bench", "bollard", "lamp"]);
  const [x0, z0, t0, x1, z1, t1] = p.bench;
  assert.deepEqual([x0 + 0, z0 + 0], [0, 0]);
  assert.ok(Math.abs(Math.sin(t0) - 1) < 0.01 && Math.abs(Math.cos(t0)) < 0.01); // local +z -> +x, east
  assert.deepEqual([x1 + 0, z1], [0, 0]); // 2 m from the centre line is past the 1.25 m edge + 0.6 m gap: stays
  assert.ok(Math.abs(Math.cos(t1) - 1) < 0.01); // faces +z, south, the path
  const onPath = props([{ kind: "bench", at, dir: null }], [[[-50, 0.5], [50, 0.5], 1.25]]).bench;
  assert.ok(Math.abs(onPath[1] - (0.5 - 1.85)) < 0.06); // off the path surface, onto its north edge
  assert.deepEqual(p.bollard.map((v) => v + 0), [0, 0, 0]);
  assert.equal(p.lamp[2], 0);
});

test("furniture a model draws is not drawn twice", () => {
  assert.deepEqual(props([{ kind: "bike_rack", at: [51.0773352, -114.1323016], dir: null }, { kind: "bike_repair", at: [51.07735, -114.1323308], dir: null }], []), {});
});

test("the MSC food-court tables are dropped and EEEL plaza bollards are steel, stood where mapped", () => {
  const p = props([
    { kind: "picnic_table", at: [51.078166, -114.1311025], dir: null },
    { kind: "bollard", at: [51.08072, -114.1299], dir: null },
    { kind: "bollard", at: [51.078, -114.13], dir: null },
  ], []);
  assert.deepEqual(Object.keys(p).sort(), ["bollard", "bollard_steel"]);
  const [x, z] = project([51.08072, -114.1299]);
  assert.deepEqual(p.bollard_steel, [Math.round(x * 10) / 10, Math.round(z * 10) / 10, 0]);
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
});

test("surface and width tags show: a dirt path in its own colour, as wide as tagged", () => {
  const bare = { areas: [], trees: [], stops: [], stations: [], trainStops: [], lots: [] };
  const draw = (tags: Record<string, string>, width?: number) =>
    bakeOsmGround({ ...bare, lines: [{ kind: "path", highway: "path", line: [[51.078, -114.131], [51.078, -114.129]], tags, width }] }).tiles[0];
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
