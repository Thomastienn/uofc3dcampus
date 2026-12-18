import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels, LABEL_KINDS, readLabels } from "./labels.ts";

test("allLabels sets every kind", () => {
  const off = allLabels(false);
  assert.deepEqual(Object.keys(off), Object.keys(LABEL_KINDS));
  assert.ok(Object.values(off).every((v) => v === false));
});

test("readLabels reads back what was saved", () => {
  const l = { ...allLabels(true), room: false, lot: false };
  assert.deepEqual(readLabels(() => JSON.stringify(l)), l);
});

test("readLabels falls back to on, the scooters to off", () => {
  const on = { ...allLabels(true), scooter: false };
  assert.deepEqual(readLabels(() => null), on);
  assert.deepEqual(readLabels(() => "{not json"), on);
  assert.deepEqual(readLabels(() => "null"), on);
  assert.deepEqual(readLabels(() => "[false]"), on);
  assert.deepEqual(readLabels(() => { throw new Error("storage blocked"); }), on);
  assert.deepEqual(readLabels(() => '{"room":"no","stop":false,"extra":false}'), { ...on, stop: false });
  assert.deepEqual(readLabels(() => '{"scooter":true}'), allLabels(true));
});
