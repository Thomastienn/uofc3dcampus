import assert from "node:assert/strict";
import { test } from "node:test";
import { scanOf } from "./scans.ts";

test("stone and concrete get a photographed surface and rain stains, glass and steel get no grain", () => {
  for (const name of ["cf_concrete", "cf_precast_light", "cf_sandstone", "cf_brick_red", "facade_trim"]) assert.ok(scanOf(name)[1] > 0 && scanOf(name)[2] > 0, name);
  for (const name of ["cf_metal_dark", "cf_ribbed", "cf_mullion", "cf_sign"]) assert.equal(scanOf(name)[1], 0, name);
});

test("only roofs are laid with gravel", () => {
  const top = (name: string) => scanOf(name)[3];
  assert.equal(top("cf_roof_grey"), top("facade_trim"));
  for (const name of ["cf_concrete_grey", "cf_pavement", "cf_roof_white", "cf_metal_dark"]) assert.notEqual(top(name), top("cf_roof_grey"), name);
});
