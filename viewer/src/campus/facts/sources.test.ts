import assert from "node:assert/strict";
import { test } from "node:test";
import { isOld, LIMIT, pageRead, readOn } from "./sources.ts";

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

test("a read date says its age once it is over two months, and that the page has changed since", () => {
  const now = new Date("2027-03-10T12:00Z"), ago = (date: string) => /\((.*)\)/.exec(readOn(date, now))?.[1];
  assert.deepEqual(["2027-01-12", "2027-01-05", "2026-03-10", "2024-01-10"].map(ago), [undefined, "2 months ago", "12 months ago", "3 years ago"]);
  assert.match(pageRead({ read: "2026-12-10", changed: "2027-01-05" }, now), /^read .*10.* \(3 months ago\), the page has changed since$/);
  assert.equal(pageRead({ read: "2026-12-10" }, now), readOn("2026-12-10", now));
});
