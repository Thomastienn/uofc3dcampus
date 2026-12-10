import assert from "node:assert/strict";
import { test } from "node:test";
import { allModels, exteriorKind, readModels } from "./models.ts";

test("exteriorKind sorts exterior models by code prefix", () => {
  assert.equal(exteriorKind("AB"), "buildings");
  assert.equal(exteriorKind("STN_BRENTWOOD"), "buildings");
  assert.equal(exteriorKind("ART_BEAR"), "art");
  assert.equal(exteriorKind("SPT_FIELD_2"), "sports");
  assert.equal(exteriorKind("BR_BI_ST"), "structures");
  assert.equal(exteriorKind("STR_SIGNS"), "structures");
});

test("readModels reads back what was saved and falls back to on", () => {
  const m = { ...allModels(true), art: false, birds: false };
  assert.deepEqual(readModels(() => JSON.stringify(m)), m);
  // Graphics owns these: an off saved before they left the Models tab reads on
  assert.deepEqual(readModels(() => JSON.stringify({ ...m, trees: false, cars: false, traffic: false })), m);
  assert.deepEqual(readModels(() => null), allModels(true));
});
