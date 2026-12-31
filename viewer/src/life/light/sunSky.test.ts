import assert from "node:assert/strict";
import { test } from "node:test";
import { cityLight } from "../../ultra/light.ts";
import { golden } from "./palette.ts";
import { film } from "./film.ts";
import { bright } from "./overcast.ts";
import { sunSky } from "./sunSky.ts";

/** How far linear sRGB light lies above (+, green) or below (-, pink) the CIE daylight locus, in y. */
function offLocus([r, g, b]: number[]) {
  const X = 0.4124 * r + 0.3576 * g + 0.1805 * b, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = 0.0193 * r + 0.1192 * g + 0.9505 * b;
  const x = X / (X + Y + Z), y = Y / (X + Y + Z);
  return y - (-3 * x * x + 2.87 * x - 0.275);
}

test("sun and sky together light the ground in a colour daylight has, not pink", () => {
  for (const e of [2, 5, 8, 10, 14, 18, 25, 40, 60]) {
    const r = (e * Math.PI) / 180, at = { x: Math.cos(r), y: Math.sin(r), z: 0 };
    const { sunE, skyE } = sunSky(cityLight(at, e, at), e, at.y, undefined, golden(e));
    const off = offLocus(sunE.map((v, i) => v * at.y + skyE[i]));
    assert.ok(Math.abs(off) < 0.006, `sun ${e} degrees up: ${off.toFixed(4)} off`);
  }
});

test("sunlit snow is brighter than snow in shade, all winter day long but for its ends", () => {
  for (const e of [12, 15, 20, 25]) {
    const r = (e * Math.PI) / 180, at = { x: Math.cos(r), y: Math.sin(r), z: 0 };
    const { sunE, skyE } = sunSky(cityLight(at, e, at), e, at.y, undefined, golden(e), 1);
    const seen = (light: number[]) => bright(film.of(light.map((v) => (v * 0.6) / Math.PI)));
    const lit = seen(sunE.map((v, i) => v * at.y + skyE[i])), shade = seen(skyE);
    assert.ok(lit > 1.2 * shade && lit < 0.85, `sun ${e} degrees up: ${lit.toFixed(2)} against ${shade.toFixed(2)}`);
  }
});
