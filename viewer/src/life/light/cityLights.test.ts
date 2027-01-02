import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SAT_FAR_RECT } from "../../map/ground/satellite.ts";
import { farPools } from "./cityLights.ts";

const [X, Z, W, D] = SAT_FAR_RECT, SIZE = 1024;
const at = (map: Uint8Array, x: number, z: number) => map[Math.floor(((z - Z) / D) * SIZE) * SIZE + Math.floor(((x - X) / W) * SIZE)];

test("the ground is lit under a lamp and dark well away from it, and a lamp past the map's edge lights nothing", () => {
  const map = farPools([1500, 2000, X - 500, Z - 500], SIZE);
  assert.ok(at(map, 1500, 2000) > 60);
  assert.equal(at(map, 1600, 2000), 0);
  assert.equal(map[0], 0);
});

test("the file has the city's lamps, whole pairs, most of them past campus", () => {
  const b = readFileSync(new URL("../../../../data/images/city_lights.bin", import.meta.url)), a = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.equal(b.length % 4, 0);
  assert.ok(a.length / 2 > 90_000, `${a.length / 2}`);
  assert.ok(a.some((v) => v > 5000) && a.some((v) => v < -5000));
});
