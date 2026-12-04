import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { bakeOsmGround, MAP_KINDS } from "./osmGround.ts";
import { PAVING_UNIFORM, PAVINGS, pavingKey, stripeBearing } from "./paving.ts";

const bytes = (c: number[]) => {
  const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); // as Batch.fill, then bin.ts
  return [k.r, k.g, k.b].map((v) => Math.round(v * 255));
};

test("each paving area keys its fill as linear bytes (1, 2, i + 1), which no map kind uses", () => {
  PAVINGS.forEach((_, i) => assert.deepEqual(bytes(pavingKey(i)), [1, 2, i + 1]));
  const kinds = Object.values(MAP_KINDS).map(({ color: c }) => bytes([c >> 16, (c >> 8) & 255, c & 255].map((v) => v / 255)).join());
  assert.ok(kinds.every((k) => !k.startsWith("1,2,")));
});

test("stripes run as given, along or across a walk's centre line", () => {
  const walk = (bearing: "along" | "across") => stripeBearing({ name: "", look: "bands", bearing, unit: 1, seg: 0.5, tones: [0, 0], line: [[51, -114], [51.001, -114]] });
  assert.equal(Math.round(walk("along")), 0); // due north
  assert.equal(Math.round(walk("across")), 90);
  assert.equal(stripeBearing(PAVINGS[0]), 67);
});

test("the shader table has 4 vec4 per area and unit stripe axes", () => {
  assert.equal(PAVING_UNIFORM.length, PAVINGS.length * 16);
  for (let i = 0; i < PAVINGS.length; i++) assert.ok(Math.abs(Math.hypot(PAVING_UNIFORM[i * 16], PAVING_UNIFORM[i * 16 + 1]) - 1) < 1e-9);
});

test("the bake draws every paving area as key-coloured fills above the paths", () => {
  const doc = { areas: [], lines: [], trees: [], stops: [], stations: [], trainStops: [], lots: [] };
  const { tiles } = bakeOsmGround(doc);
  const keys = new Set<string>(), ys: number[] = [];
  for (const t of tiles)
    for (let k = 0; k < t.fillCol.length; k += 3) {
      const key = t.fillCol.slice(k, k + 3).map((v) => Math.round(v * 255)).join();
      if (key.startsWith("1,2,")) keys.add(key), ys.push(t.fillPos[k + 1]); // the rest: fences and placed items
    }
  assert.deepEqual([...keys].sort(), PAVINGS.map((_, i) => `1,2,${i + 1}`).sort());
  assert.ok(ys.every((y) => y > MAP_KINDS.path.y && y < MAP_KINDS.rail.y));
});
