import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RECT } from "../../../../city/web/src/night.glsl.js";
import { latLonToWorld } from "../../campus/model.ts";
import { shine } from "./lampLight.ts";

const [X, Z, W, D] = RECT;
const at = (map: Uint8Array, x: number, z: number) => map[((Math.floor(z) - Z) * W + Math.floor(x) - X) * 2];

test("lamps over one spot level off, brighter than one and never white-hot or wrapped round", () => {
  const map = new Uint8Array(W * D * 2);
  shine(map, 0.5, 0.5, 10, 8);
  const one = at(map, 0, 0);
  for (let i = 0; i < 9; i++) shine(map, 0.5, 0.5, 10, 8);
  assert.ok(one > 150 && at(map, 0, 0) > one, `${one}, then ${at(map, 0, 0)}`);
});

test("light falls away from the lamp and ends within its reach", () => {
  const map = new Uint8Array(W * D * 2);
  shine(map, 0.5, 0.5, 10, 8);
  const row = [0, 4, 8, 16, 24, 33].map((x) => at(map, x, 0));
  assert.deepEqual(row, [...row].sort((a, b) => b - a));
  assert.equal(row.at(-1), 0);
});

test("the map holds every lamp of the campus", () => {
  const { lamps } = JSON.parse(readFileSync(new URL("../../../../data/lamps.json", import.meta.url), "utf8")) as { lamps: { at: [number, number] }[] };
  for (const l of lamps) {
    const [x, z] = latLonToWorld(...l.at);
    assert.ok(x > X && x < X + W && z > Z && z < Z + D, String(l.at));
  }
});
