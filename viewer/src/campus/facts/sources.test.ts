import assert from "node:assert/strict";
import { test } from "node:test";
import { isOld, LIMIT, readOn } from "./sources.ts";

test("a source is old only past its limit", () => {
  const now = new Date("2026-12-11T12:00Z");
  assert.equal(isOld("April 2026", LIMIT.hours, now), true);
  assert.equal(isOld("September 2026", LIMIT.hours, now), false);
  assert.equal(isOld("2026-12-10", LIMIT.sections, now), false);
  assert.equal(isOld("2026-11-20", LIMIT.sections, now), true);
  assert.equal(isOld("2026-11-20", LIMIT.dining, now), false);
  assert.equal(isOld("2026-11-01", LIMIT.dining, now), true);
});

test("a date not understood is never called old", () => assert.equal(isOld("soon", 1), false));

test("a read date names its own day, not the day before", () => assert.match(readOn("2026-12-10"), /10/));
