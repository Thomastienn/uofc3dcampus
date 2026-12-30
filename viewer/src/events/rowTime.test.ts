import assert from "node:assert/strict";
import { test } from "node:test";
import type { CampusEvent } from "./read.ts";
import { rowTime } from "./rowTime.ts";

test("a row leaves out what its heading says, and names any other day", () => {
  const at = (day: number, h: number) => Date.UTC(2026, 11, day, h + 6), now = at(14, 13); // 13:00 in Calgary
  const say = (start: number, end: number, more: Partial<CampusEvent> = {}) => rowTime({ title: "x", start, end, place: "", url: "", host: "", tags: [], ...more } as CampusEvent, now);
  assert.equal(say(at(14, 9), at(14, 16)), "Until 16:00");
  assert.equal(say(at(14, 17), at(14, 19)), "17:00 to 19:00");
  assert.equal(say(at(14, 12), at(14, 12), { missing: "end" }), "Started 12:00");
  assert.equal(say(at(14, 12), at(14, 12), { missing: "time" }), "Time not given");
  assert.equal(say(at(14, 0), at(15, 0), { allDay: true }), "All day");
  assert.equal(say(at(15, 9), at(15, 11)), "Tomorrow 09:00 to 11:00");
});
