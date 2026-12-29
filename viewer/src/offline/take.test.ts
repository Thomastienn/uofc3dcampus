import assert from "node:assert/strict";
import { test } from "node:test";
import { closed, mayTake } from "./take.ts";

const now = { hidden: false, idle: true, touched: false, shown: 2000, opened: true };

test("a page that has just opened or come back takes the new build before the person starts", () => {
  assert.ok(mayTake(now));
  assert.ok(mayTake({ ...now, idle: false }), "a link's card opens again from the address");
  assert.ok(mayTake({ ...now, opened: false }));
  assert.ok(!mayTake({ ...now, opened: false, idle: false }), "back to an open route");
});

test("a page in use is never reloaded, and one read for a while is not either", () => {
  assert.ok(!mayTake({ ...now, touched: true }));
  assert.ok(!mayTake({ ...now, shown: 20_000 }));
});

test("out of sight it takes the new build, unless something is open", () => {
  assert.ok(mayTake({ ...now, hidden: true, touched: true, shown: 1e6, opened: false }));
  assert.ok(!mayTake({ ...now, hidden: true, idle: false, touched: true }));
  assert.ok(mayTake({ ...now, hidden: true, idle: false }), "a tab opened in the background has only what its link opened");
});

test("what a link opened and the person closed does not open again", () => {
  assert.equal(closed("https://x/?place=MS+211&map=3D#cam=1,2,3"), "https://x/?map=3D#cam=1,2,3");
  assert.equal(closed("https://x/?from=A&to=B&to=C&loop="), "https://x/");
});
