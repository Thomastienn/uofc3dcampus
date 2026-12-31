import assert from "node:assert/strict";
import { test } from "node:test";
import { SAT_PAVED_OPACITY, satEdge, satelliteCoreUrl, satelliteFade, satelliteFarUrl, satelliteUrl, satSeasonColor, satUniforms, terrainRect } from "./satellite.ts";

test("paved satellite overlay defaults to 90% opacity", () => {
  assert.equal(SAT_PAVED_OPACITY, 0.9);
  assert.equal(satUniforms.cfSatPaved.value, 0.9);
});

test("up close the sharp aerial stays on paths and plazas, the blurrier one mostly goes", () => {
  assert.ok(satelliteFade("sharp") < 0.3);
  assert.ok(satelliteFade("standard") > 0.6);
});

test("satelliteUrl and the core follow the Satellite ground setting", () => {
  assert.equal(satelliteUrl("off"), null);
  assert.equal(satelliteUrl("standard"), "/images/satellite_md.webp");
  assert.equal(satelliteUrl("sharp"), "/images/satellite_hi.webp");
  assert.equal(satelliteFarUrl("off"), null);
  assert.equal(satelliteFarUrl("standard"), "/images/satellite_far.webp");
  assert.equal(satelliteFarUrl("sharp"), "/images/satellite_far_hi.webp");
  assert.equal(satelliteFarUrl("sharp", true), "/images/satellite_far.webp"); // a phone keeps the small one
  assert.equal(satelliteFarUrl("off", true), null);
  assert.equal(satelliteCoreUrl("off"), null);
  assert.equal(satelliteCoreUrl("standard"), "/images/satellite_core_md.webp");
  assert.equal(satelliteCoreUrl("sharp"), "/images/satellite_core.webp");
});


test("terrainRect matches terrain.ts mesh() grid-centre bounds and handles missing terrain", () => {
  assert.deepEqual(terrainRect(null), [0, 0, 1, 1]);
  assert.deepEqual(
    terrainRect({ datumM: 1109, x0: -1481, z0: -1276, step: 16, nx: 157, nz: 197, buildings: {}, tin: { x0: -1473, z0: -1268, step: 2, n: 2048, w: 1248, h: 1568, v: [], t: [] } }),
    [-1473, -1268, 156 * 16, 196 * 16],
  );
});

test("satEdge is 1 well inside [0, 1]^2 and 0 on or outside the boundary", () => {
  assert.equal(satEdge(0.5, 0.5), 1);
  assert.equal(satEdge(0.05, 0.95), 1);
  assert.equal(satEdge(0, 0.5), 0);
  assert.equal(satEdge(1, 0.5), 0);
  assert.equal(satEdge(-0.1, 0.5), 0);
  assert.equal(satEdge(0.5, 1.2), 0);
  assert.ok(satEdge(0.02, 0.5) > 0 && satEdge(0.02, 0.5) < 1);
});

test("satSeasonColor shifts green lawns to warm straw in winter without tinting gray roofs or driveways", () => {
  const lawn: [number, number, number] = [0.1, 0.21, 0.05];
  // Summer (lifeGreen = 1): unchanged
  assert.deepEqual(satSeasonColor(lawn, 1), lawn);
  // Winter (lifeGreen = 0): red rises past green and blue drops to warm straw
  const winterLawn = satSeasonColor(lawn, 0);
  assert.ok(winterLawn[0] > winterLawn[1] && winterLawn[1] > winterLawn[2]);
  // Neutral gray roof/road: untouched even in winter
  const gray: [number, number, number] = [0.25, 0.25, 0.25];
  assert.deepEqual(satSeasonColor(gray, 0), gray);
  // Warm concrete/soil: untouched in winter
  const concrete: [number, number, number] = [0.28, 0.26, 0.22];
  assert.deepEqual(satSeasonColor(concrete, 0), concrete);
});
