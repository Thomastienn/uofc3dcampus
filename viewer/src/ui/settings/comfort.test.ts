import assert from "node:assert/strict";
import { test } from "node:test";
import { COMFORT, readComfort } from "./comfort.ts";

test("readComfort: saved picks, anything else Normal", () => {
  assert.deepEqual(readComfort('{"labels":"large","look":"slow","view":"wide"}'), { labels: "large", look: "slow", view: "wide" });
  assert.deepEqual(readComfort('{"labels":"toString","look":2}'), COMFORT);
  assert.deepEqual([readComfort(null), readComfort("null"), readComfort("{no")], [COMFORT, COMFORT, COMFORT]);
});
