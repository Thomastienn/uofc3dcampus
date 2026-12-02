import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEvent } from "./worker.ts";

const id = "0b5f3c1e-6a7d-4f2b-9c1d-2e3f4a5b6c7d";

test("parseEvent keeps a good event", () => {
  assert.deepEqual(parseEvent(JSON.stringify({ name: "search", device: id, mobile: true, data: { q: "ST 140", hits: 3 } })),
    { name: "search", device: id, mobile: 1, data: '{"q":"ST 140","hits":3}' });
});

test("parseEvent drops what is not ours", () => {
  assert.equal(parseEvent("not json"), null);
  assert.equal(parseEvent(JSON.stringify({ name: "drop table", device: id })), null);
  assert.equal(parseEvent(JSON.stringify({ name: "open", device: "x'; --" })), null);
  assert.equal(parseEvent(JSON.stringify({ name: "open", device: id, data: { q: "x".repeat(1100) } })), null);
  assert.equal(parseEvent("x".repeat(3000)), null);
});

test("parseEvent stores non-object data as {}", () => {
  assert.equal(parseEvent(JSON.stringify({ name: "open", device: id, data: [1, 2] }))?.data, "{}");
});
