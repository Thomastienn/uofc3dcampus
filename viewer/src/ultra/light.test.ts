import assert from "node:assert/strict";
import { test } from "node:test";
import { cityLight } from "./light.ts";

const at = (az: number, el: number) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return { x: Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) };
};
const near = (got: number[], want: number[]) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6, `${got} is not ${want}`));

test("the morning the city was baked for changes nothing but the white balance", () => {
  const s = at(96, 30), l = cityLight(s, 30, s);
  for (const k of ["uSkyH", "uSkyTop"] as const) near(l[k], [1, 1, 1]);
  near(l.sunE, [0.945, 1, 1.087]);
  near(l.skyE, [1.46, 1.2, 1.0]);
  near(l.uGlow, [0, 0, 0]);
  near(l.uDay, [1, 0, 0, 0]);
  near(l.sun, [s.x, -s.z, s.y]);
});

test("night: dim, stars out, windows lit", () => {
  const l = cityLight(at(0, -30), -30, at(120, 50));
  assert.ok(Math.max(...l.sunE) < 0.3 && Math.max(...l.skyE) < 0.5);
  near(l.uDay.slice(0, 3), [0, 1, 1]);
});

test("a low sun is red and turns the sky picture to it", () => {
  const l = cityLight(at(230, 3), 3, at(230, 15));
  assert.ok(l.sunE[0] > 2 * l.sunE[2]);
  assert.ok(l.uGlow[0] > 0.5);
  near([l.uDay[3]], [((96 - 230) * Math.PI) / 180 + 2 * Math.PI]);
});
