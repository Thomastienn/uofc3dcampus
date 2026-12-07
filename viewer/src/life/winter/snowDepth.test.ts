import assert from "node:assert/strict";
import { test } from "node:test";
import { shadeSnow, snowDepth, snowHold } from "./snowDepth.ts";

const LAWN: [number, number, number] = [0.1, 0.17, 0.06];
const ROOF: [number, number, number] = [0.32, 0.31, 0.29];
const ASPHALT: [number, number, number] = [0.11, 0.11, 0.115];
const SHADOW: [number, number, number] = [0.025, 0.035, 0.02];
const FLAT: [number, number, number] = [0, 1, 0];

const luma = ([r, g, b]: readonly [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

test("snowHold orders open lawn > roof > summer tree shadow > asphalt road", () => {
  const lawn = snowHold(LAWN);
  const roof = snowHold(ROOF);
  const shadow = snowHold(SHADOW);
  const asphalt = snowHold(ASPHALT);
  assert.ok(lawn > 0.95, `expected open lawn hold ~1, got ${lawn}`);
  assert.ok(roof > 0.6 && roof < 0.75, `expected roof hold mid-high, got ${roof}`);
  // Summer tree shadows stay snow-covered (~0.45..0.55) instead of punching bare holes
  assert.ok(shadow > 0.42 && shadow < 0.6, `expected tree shadow hold medium, got ${shadow}`);
  assert.ok(asphalt > 0.25 && asphalt < 0.42, `expected asphalt hold thin, got ${asphalt}`);
  assert.ok(lawn > roof && roof > shadow && shadow > asphalt);
});

test("snowDepth is zero when lifeSnow is zero regardless of surface or slope", () => {
  assert.equal(snowDepth(0, LAWN, FLAT, 1), 0);
  assert.equal(snowDepth(0, ASPHALT, [0, 0.95, -0.31], 0.9), 0);
});

test("snowDepth respects north/flat > south > steep slope modifiers", () => {
  const north = snowDepth(0.7, ROOF, [0, 0.985, -0.17], 0.5);
  const flat = snowDepth(0.7, ROOF, FLAT, 0.5);
  const south = snowDepth(0.7, ROOF, [0, 0.985, 0.17], 0.5);
  const steep = snowDepth(0.7, ROOF, [0, 0.85, 0.52], 0.5);
  assert.ok(north > flat, `north ${north} should exceed flat ${flat}`);
  assert.ok(flat > south, `flat ${flat} should exceed south ${south}`);
  assert.ok(south > steep, `south ${south} should exceed steep ${steep}`);
});

test("snowDepth ramps cleanly from early winter frost to balanced mid-winter drifts", () => {
  const earlyLawn = snowDepth(0.25, LAWN, FLAT, 0.7);
  const earlyRoad = snowDepth(0.25, ASPHALT, FLAT, 0.7);
  assert.ok(earlyLawn > 0.2 && earlyLawn < 0.45, `early lawn frost ${earlyLawn}`);
  assert.ok(earlyRoad < 0.12, `early road nearly bare ${earlyRoad}`);

  const midLawnScoured = snowDepth(1, LAWN, FLAT, 0.1);
  const midLawnDrift = snowDepth(1, LAWN, FLAT, 0.9);
  const midRoad = snowDepth(1, ASPHALT, FLAT, 0.5);
  const midShadow = snowDepth(1, SHADOW, FLAT, 0.5);
  assert.ok(midLawnScoured > 0.6 && midLawnScoured < 0.8, `wind-scoured lawn ${midLawnScoured}`);
  assert.ok(midLawnDrift > 0.95, `deep lawn drift ${midLawnDrift}`);
  assert.ok(midRoad > 0.2 && midRoad < 0.4, `mid-winter asphalt stays readable ${midRoad}`);
  assert.ok(midShadow > 0.4 && midShadow < 0.65, `mid-winter shadow keeps snow blanket ${midShadow}`);
});

test("shadeSnow leaves ground unchanged at zero depth and preserves road readability at thin depth", () => {
  assert.deepEqual(shadeSnow(ASPHALT, luma(ASPHALT), 0, 0.8), ASPHALT);
  const thinRoad = shadeSnow(ASPHALT, luma(ASPHALT), 0.3, 0);
  const deepLawn = shadeSnow(LAWN, luma(LAWN), 0.95, 0);
  // Thinly dusted road stays clearly darker than deep snow
  assert.ok(luma(thinRoad) < 0.35, `thin road stayed dark enough (${luma(thinRoad)})`);
  assert.ok(luma(deepLawn) > 0.78, `deep snow reads bright white (${luma(deepLawn)})`);
});

test("shadeSnow gives heavy drifts brighter sunlit crests and cooler bluer shadowed troughs", () => {
  const crest = shadeSnow(LAWN, luma(LAWN), 0.95, -0.7);
  const flat = shadeSnow(LAWN, luma(LAWN), 0.95, 0);
  const trough = shadeSnow(LAWN, luma(LAWN), 0.95, 0.7);
  assert.ok(luma(crest) > luma(flat) && luma(flat) > luma(trough));
  // Shadowed trough has stronger blue-over-red bias than sunlit crest
  assert.ok(trough[2] - trough[0] > crest[2] - crest[0]);
  // At thin frost depth, drift relief is negligible
  const thinCrest = shadeSnow(ASPHALT, luma(ASPHALT), 0.18, -0.8);
  const thinTrough = shadeSnow(ASPHALT, luma(ASPHALT), 0.18, 0.8);
  assert.ok(Math.abs(luma(thinCrest) - luma(thinTrough)) < 0.01);
});
