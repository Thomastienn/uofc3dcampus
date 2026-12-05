import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { apparent, paintHorizon, sight, STRIP, type Ranges } from "./horizon.ts";

const ranges = JSON.parse(readFileSync(new URL("../../../../data/horizon.json", import.meta.url), "utf8")) as Ranges;

test("the Calgary Tower is ~6 km south-east and the Rockies ~1 degree high", () => {
  const t = sight(51.0444, -114.0631);
  assert.ok(Math.abs(t.b - 129) < 1.5 && Math.abs(t.km - 6) < 0.3, JSON.stringify(t));
  const e = apparent(2936, 82); // Three Sisters
  assert.ok(e > 0.7 && e < 1.3, `${e}`);
});

test("mountains fill the west under ~1.5 degrees and downtown the south-east, the sky stays clear above", () => {
  const px = paintHorizon(ranges), { b0, b1, e0, e1, w, h } = STRIP;
  const a = (b: number, e: number) => px[(Math.floor(((e - e0) / (e1 - e0)) * h) * w + Math.floor(((b - b0) / (b1 - b0)) * w)) * 4 + 3];
  assert.equal(a(250, 0.2), 255);
  assert.equal(a(250, 1.8), 0);
  assert.equal(a(270, 2.5), 0);
  const t = sight(51.0444, -114.0631).b;
  assert.equal(a(t, 0.5), 255, "the tower's shaft");
  assert.equal(a(t, 2.5), 0);
  assert.equal(a(170, 0.5), 0, "nothing south");
});
