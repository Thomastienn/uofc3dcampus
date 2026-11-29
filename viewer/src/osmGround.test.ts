import assert from "node:assert/strict";
import { test } from "node:test";
import { bakeOsmGround, kerb, marks, park, project, ribbon, scatter } from "./osmGround.ts";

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

test("scatter keeps trees out of holes", () => {
  const sq = (o: number, s: number): [number, number][] => [[o, o], [o + s, o], [o + s, o + s], [o, o + s]];
  const pts = scatter([sq(0, 100), sq(30, 40)], 10);
  assert.ok(pts.length > 40);
  assert.ok(pts.every(([x, z]) => x >= 0 && x <= 100 && z >= 0 && z <= 100));
  assert.ok(pts.every(([x, z]) => !(x > 30 && x < 70 && z > 30 && z < 70)));
});

test("bakeOsmGround splits far features into separate tiles", () => {
  const sq = (lat: number, lon: number) => [[lat, lon], [lat, lon + 1e-4], [lat + 1e-4, lon + 1e-4], [lat, lon]];
  const { tiles, trees } = bakeOsmGround({
    areas: [{ kind: "grass", rings: [sq(51.078, -114.13)] }, { kind: "water", rings: [sq(51.2, -114.13)] }],
    lines: [{ kind: "road", highway: "service", line: [[51.078, -114.13], [51.078, -114.129]] }],
    trees: [[51.078, -114.13]],
    stops: [], stations: [], trainStops: [], lots: [],
  });
  assert.equal(tiles.length, 2);
  assert.ok(tiles.every((b) => b.fillPos.length > 0));
  assert.deepEqual(trees.map((v) => v + 0), [0, 0]);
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
    stops: [{ at: [lat, lon], name: null, ref: "5697", routes: "9;20", shelter: true }],
    stations: [{ at: [lat, lon], name: "University" }, { at: [lat + 0.01, lon], name: "Far" }],
    trainStops: [{ at: [lat, lon + 0.0001], name: "University" }],
    lots: [{ at: [lat, lon], name: "University of Calgary Lot 10" }],
  }, [], [[[-50, 3], [50, 3], 1.5]]);
  assert.equal(m.trains.length, 1); // "Far" has no track within 40 m
  assert.ok(Math.abs(m.trains[0].z - 3) < 0.05 && m.trains[0].turn === 0); // on the east-west track, local +x east
  assert.deepEqual([m.stations[0].name, m.lots[0].name, m.stops[0].name, m.stops[0].routes], ["University station", "Lot 10", "Bus stop", "9, 20"]);
});
