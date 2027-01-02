import assert from "node:assert/strict";
import { test } from "node:test";
import { scanOf } from "./scans.ts";

test("stone and concrete get a photographed surface and rain stains, glass and steel get no grain", () => {
  for (const name of ["cf_concrete", "cf_precast_light", "cf_sandstone", "cf_brick_red", "facade_trim"]) assert.ok(scanOf(name)[1] > 0 && scanOf(name)[2] > 0, name);
  for (const name of ["cf_metal_dark", "cf_ribbed", "cf_mullion", "cf_sign"]) assert.equal(scanOf(name)[1], 0, name);
});
