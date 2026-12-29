import assert from "node:assert/strict";
import { test } from "node:test";
import type { UIState } from "../ui/store.ts";
import { AWAY, closed, idle, mayTake, onTime } from "./take.ts";

const now = { away: 2 * AWAY, idle: true, touched: false, opened: true };

test("on screen, or just out of sight, the page never reloads by itself: nobody loads the app twice", () => {
  for (const away of [0, AWAY - 1]) assert.ok(!mayTake({ ...now, away }));
});

test("long out of sight it takes the new build, unless something is open", () => {
  assert.ok(mayTake({ ...now, touched: true, opened: false }));
  assert.ok(!mayTake({ ...now, idle: false, touched: true }));
  assert.ok(!mayTake({ ...now, idle: false, opened: false }), "an open route, looked at again and left");
  assert.ok(mayTake({ ...now, idle: false }), "a tab opened in the background has only what its link opened");
});

test("a page the phone had put to sleep does not reload as the person comes back to it", () => {
  assert.ok(onTime(AWAY + 100));
  assert.ok(!onTime(10 * AWAY));
});

test("what a link opened and the person closed does not open again", () => {
  assert.equal(closed("https://x/?place=MS+211&map=3D#cam=1,2,3"), "https://x/?map=3D#cam=1,2,3");
  assert.equal(closed("https://x/?from=A&to=B&to=C&loop="), "https://x/");
  for (const q of ["event=Chess+night&at=1&by=Go", "degree=ACSCBSC&plan=B", "list=clubs&q=go&kind=arts", "find=free+food&guess", "reach=MS+211&min=5"]) assert.equal(closed(`https://x/?${q}`), "https://x/");
});

test("anything open, a location, a map mode, a past year or a download is something to lose", () => {
  const plain = { gps: { on: false }, mapMode: "none", year: null, offline: { progress: null } } as unknown as UIState;
  assert.ok(idle(0, plain) && idle(undefined, plain));
  assert.ok(!idle(1, plain));
  for (const more of [{ gps: { on: true } }, { mapMode: "busy" }, { year: 2010 }, { offline: { progress: 0 } }]) assert.ok(!idle(0, { ...plain, ...more } as UIState));
});
