import assert from "node:assert/strict";
import { test } from "node:test";
import { busLines, chain, within } from "./lines.ts";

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

test("a bus route chains a stop's road on through its class, stops sorted by the side they serve", () => {
  // x east, z south (m) to lat, lon round the world origin, as osmGround.ts project inverts
  const ll = ([x, z]: number[]) => [51.078 - z / 111195, -114.13 + x / (111195 * Math.cos((51.078 * Math.PI) / 180))];
  const road = (highway: string, pts: number[][]) => ({ kind: "road" as const, highway, line: pts.map(ll) });
  const west = road("tertiary", [[-400, 0], [0, 0]]), east = road("tertiary", [[0, 0], [400, 0]]), side = road("residential", [[0, 0], [0, 300]]);
  // south of an eastbound road is its right: going there; north: coming back; one too near the end; one off any road
  const { bus, on } = busLines([west, east, side], [[-200, 7], [100, -7], [390, 7], [0, -40]]);
  assert.equal(bus.length, 1);
  const [{ hw, there, back }] = bus;
  assert.equal(hw, "tertiary");
  assert.deepEqual([there.length, back.length], [1, 1]);
  assert.ok(Math.abs(there[0] - 200) < 0.5 && Math.abs(back[0] - 300) < 0.5, `${there} ${back}`);
  assert.ok(on.has(west) && on.has(east) && !on.has(side));
});
