import assert from "node:assert/strict";
import { test } from "node:test";
import { DAY, golden, palette } from "./palette.ts";

test("a high sun keeps high's look() exactly", () => {
  const p = palette(45);
  assert.equal(p.sunI, 3.3);
  assert.equal(p.hemiI, 1.1);
  assert.equal(p.env, 0.4);
  assert.equal(p.gold, 0);
  for (const k of ["sun", "sky", "ground", "fog", "top"] as const) assert.equal(p[k].getHex(), DAY[k].getHex(), k);
});

test("night is moonlit and dim, not black", () => {
  const p = palette(-30);
  assert.ok(!p.up && p.sunI > 0.2 && p.sunI < 1);
  assert.ok(p.hemiI > 0.6 && p.hemiI < 1.1);
  assert.ok(p.sun.b > p.sun.r, "moonlight is cool");
  assert.ok(p.fog.r < 0.05 && p.fog.b > p.fog.r, "navy horizon");
  assert.equal(p.gold, 0);
});

test("twilight blends without jumps and the low sun is warm", () => {
  for (let e = -10; e < 35; e += 0.25) {
    const a = palette(e), b = palette(e + 0.25);
    assert.ok(Math.abs(a.sunI - b.sunI) < 0.25, `sun at ${e}`);
    assert.ok(Math.abs(a.hemiI - b.hemiI) < 0.03 && Math.abs(a.env - b.env) < 0.02, `ambient at ${e}`);
    for (const k of ["sky", "ground", "fog", "top"] as const)
      assert.ok(Math.max(...(["r", "g", "b"] as const).map((c) => Math.abs(a[k][c] - b[k][c]))) < 0.03, `${k} at ${e}`);
  }
  assert.equal(palette(0).sunI, 0);
  assert.equal(palette(0.001).sunI < 0.1, true);
  const low = palette(3).sun;
  assert.ok(low.r > low.b * 1.5, "warm low sun");
  assert.equal(golden(2), 1);
  assert.equal(golden(-6), 0);
  assert.equal(golden(14), 0);
});

test("night is a soft dusk for wayfinding: a roof gets 35-40% of noon's brightness on screen", () => {
  const lum = (c: { r: number; g: number; b: number }) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  // sun or moon at its sine of elevation (moon: MOON.y) plus the sky fill
  const roof = (e: number, up: number) => { const p = palette(e); return p.sunI * lum(p.sun) * up + p.hemiI * lum(p.sky); };
  const screen = (roof(-30, 0.815) / roof(45, Math.SQRT1_2)) ** (1 / 2.2); // linear light to display brightness
  assert.ok(screen > 0.35 && screen < 0.4, `${screen}`);
});
