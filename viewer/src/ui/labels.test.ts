import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels, anyLabels, LABEL_KINDS, readLabels } from "./labels.ts";

test("allLabels sets every kind; anyLabels is on while one is", () => {
  const off = allLabels(false);
  assert.deepEqual(Object.keys(off), Object.keys(LABEL_KINDS));
  assert.equal(anyLabels(off), false);
  assert.equal(anyLabels({ ...off, water: true }), true);
  assert.equal(anyLabels(allLabels(true)), true);
});

test("readLabels reads back what was saved", () => {
  const l = { ...allLabels(true), room: false, lot: false };
  assert.deepEqual(readLabels(() => JSON.stringify(l)), l);
});

test("readLabels falls back to on", () => {
  const on = allLabels(true);
  assert.deepEqual(readLabels(() => null), on);
  assert.deepEqual(readLabels(() => "{not json"), on);
  assert.deepEqual(readLabels(() => "null"), on);
  assert.deepEqual(readLabels(() => "[false]"), on);
  assert.deepEqual(readLabels(() => { throw new Error("storage blocked"); }), on);
  assert.deepEqual(readLabels(() => '{"room":"no","stop":false,"extra":false}'), { ...on, stop: false });
});
