import assert from "node:assert/strict";
import { test } from "node:test";
import { bright, CLEAR, greyed, overcast } from "./overcast.ts";

const sky = (cloud: number, falling: "rain" | "snow" | null = null, weather_code = 3) => overcast({ cloud, falling, raw: { current: { weather_code }, hourly: {} } });

test("a partly cloudy day keeps its light; a closed sky takes the sun, and rain and thunder more of the light", () => {
  assert.deepEqual([overcast(null), sky(0.25), sky(0.7)], [CLEAR, CLEAR, CLEAR]);
  assert.equal(sky(1).grey, 1);
  const by = [sky(1, "snow"), sky(1), sky(1, "rain"), sky(1, "rain", 95)].map((o) => o.light);
  assert.deepEqual(by, [...by].sort((a, b) => b - a));
  assert.ok(by[3] > 0.3);
});

test("a night is not darkened by its clouds", () => assert.equal(overcast({ cloud: 1, falling: "rain", raw: null }, 0).light, 1));

test("grey keeps a colour's brightness but for the light it loses", () => {
  const c = [0.4, 0.8, 1.2], g = greyed(c, { grey: 1, light: 0.5 });
  assert.ok(Math.abs(bright(g) / bright(c) - 0.5) < 0.02 && Math.max(...g) / Math.min(...g) < 1.25);
  assert.deepEqual(greyed(c, CLEAR), c);
});
