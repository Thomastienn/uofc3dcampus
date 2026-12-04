import assert from "node:assert/strict";
import { test } from "node:test";
import { busLines, chain, headsign, within } from "./lines.ts";

const way = (osm: string, line: number[][]) => ({ osm, kind: "rail" as const, highway: null, line });

test("a track chains on end to end, straight through a switch, and not back on itself", () => {
  const seed = way("a", [[0, 0], [1, 0]]);
  const ahead = way("b", [[1, 0], [2, 0]]), siding = way("c", [[1, 0], [1.5, 1]]), back = way("d", [[1, 0], [0.5, 0.1]]);
  const before = way("e", [[-1, 0], [0, 0]]);
  assert.deepEqual(chain(seed, [seed, siding, back, ahead, before]), [[-1, 0], [0, 0], [1, 0], [2, 0]]);
});

test("lines cut to the radius in runs, short ones dropped", () => {
  const runs = within([[0, 0], [100, 0], [2000, 0], [0, 50], [0, 60]], 1500);
  assert.deepEqual(runs, [[[0, 0], [100, 0]]]);
});

test("a real bus route: one line per run inside the map, stops by it, its ways marked, the headsign from its name", () => {
  // x east, z south (m) to lat, lon round the world origin, as osmGround.ts project inverts
  const ll = ([x, z]: number[]) => [51.078 - z / 111195, -114.13 + x / (111195 * Math.cos((51.078 * Math.PI) / 180))];
  const road = (osm: number, highway: string, pts: number[][]) => ({ osm: `way/${osm}`, kind: "road" as const, highway, line: pts.map(ll) });
  const west = road(1, "tertiary", [[-1000, 0], [0, 0]]), east = road(2, "residential", [[0, 0], [400, 0]]), side = road(3, "tertiary", [[0, 0], [0, 300]]);
  // west to east, then out past the map's edge (x 1500) and back in: two runs
  const line = [[-1000, 0], [0, 0], [400, 0], [1400, 0], [1600, 0], [1600, 400], [1400, 400], [1000, 400]].map(ll);
  // one by the road, one too far off it, one too near the start, one on the second run
  const stops = [[-500, 7], [-200, 40], [-950, 7], [1200, 407]].map(ll);
  const { bus, on } = busLines([west, east, side], [{ ref: "9", name: "9 Chinook Station", to: null, ways: [1, 2, 9], line, stops }]);
  assert.equal(bus.length, 2);
  const [a, b] = bus;
  assert.deepEqual([a.ref, a.to, a.hw, b.to], ["9", "Chinook Station", "tertiary", "Chinook Station"]);
  assert.ok(Math.abs(a.stops[0] - 500) < 0.5 && a.stops.length === 1, `${a.stops}`);
  assert.ok(Math.abs(b.stops[0] - 200) < 0.5 && b.stops.length === 1, `${b.stops}`);
  assert.ok(on.has(west) && on.has(east) && !on.has(side));
});

test("headsigns lose the route number and the line's name", () => {
  assert.equal(headsign({ name: "MAX Orange to Brentwood", to: "Brentwood" }), "Brentwood");
  assert.equal(headsign({ name: "Northmount", to: null }), "Northmount");
  assert.equal(headsign({ name: null, to: "Rundle Station" }), "Rundle Station");
  assert.equal(headsign({ name: "Sunridge", to: "Rundle Station" }), "Rundle Station");
});
