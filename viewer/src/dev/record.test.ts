import assert from "node:assert/strict";
import { test } from "node:test";
import { recorder } from "./record.ts";

test("recorder keeps nothing while off, thins motion to 20 Hz, keeps every fix and state", () => {
  const r = recorder();
  r.add("fix", 0, { x: 1 });
  assert.equal(r.count, null);
  r.start();
  for (let i = 0; i < 60; i++) r.add("motion", (i * 1000) / 60, { a: [0, 0, 1] }); // 1 s at 60 Hz
  r.add("fix", 500, { x: 2 });
  r.add("state", 501, { state: { kind: "outdoor" } });
  const log = r.stop();
  assert.equal(log.filter((e) => e.type === "motion").length, 20);
  assert.deepEqual(log.filter((e) => e.type !== "motion"), [{ x: 2, type: "fix", t: 500 }, { state: { kind: "outdoor" }, type: "state", t: 501 }]);
  assert.equal(r.count, null);
});
