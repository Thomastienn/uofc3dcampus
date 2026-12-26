import assert from "node:assert/strict";
import { test } from "node:test";
import { cloudMix } from "./clouds.ts";

const of = (cloud: number, falling: "snow" | "rain" | null = null, code = 0) => cloudMix({ cloud, falling, raw: { current: { weather_code: code }, hourly: {} } }).map((v) => +v.toFixed(2));

test("a clear sky has no clouds, a fair one the photo's, an overcast one a closed sheet, and rain and storms darken it", () => {
  assert.deepEqual(of(0), [0, 0, 0, 0]);
  assert.deepEqual(of(0.25), [1, 0, 0, 0]);
  assert.deepEqual(cloudMix(null), [1, 0, 0, 0]); // a picked date: no weather
  const [, more, sheet] = of(0.6);
  assert.ok(more > 0.5 && sheet === 0);
  assert.deepEqual(of(1).slice(0, 3), [1, 1, 1]);
  assert.ok(of(1)[3] < of(0.9, "rain")[3] && of(0.9, "rain")[3] < of(0.9, "rain", 95)[3]);
});
