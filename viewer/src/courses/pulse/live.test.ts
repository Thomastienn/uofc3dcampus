import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ui } from "../../ui/store.ts";
import { busy, readTime } from "./live.ts";

const AT = { date: "2027-01-19", slot: 22 }, SB = { id: "SB", name: "Science B", floors: [] };
beforeEach(() => (busy.show(false), ui.set({ mapMode: "none", building: null, place: null })));

test("the map shows how busy it is while the panel is open, then what it showed before", () => {
  ui.set({ mapMode: "food" });
  busy.show(true);
  assert.equal(ui.get().mapMode, "busy");
  busy.pick(AT);
  busy.show(false);
  assert.equal(ui.get().mapMode, "food");
  assert.equal(busy.get().picked, null, "the time picked goes with it");
});

test("a building picked on that map is looked at on it, at the same time", () => {
  busy.show(true);
  busy.pick(AT);
  ui.set({ building: SB });
  busy.show(false);
  assert.equal(ui.get().mapMode, "busy");
  assert.deepEqual(busy.get().picked, AT);
  ui.set({ mapMode: "none" });
  assert.equal(busy.get().picked, null);
});

test("opened over the busy map, it starts at the time that map shows; over another, at now", () => {
  ui.set({ mapMode: "busy" });
  busy.pick(AT);
  busy.show(true);
  assert.deepEqual(busy.get().picked, AT);
  busy.show(false);
  ui.set({ mapMode: "none" });
  busy.pick(AT); // on a building's card
  busy.show(true);
  assert.equal(busy.get().picked, null);
});

test("a room searched for is not", () => {
  busy.show(true);
  ui.set({ building: SB, place: { b: "SB", bName: "Science B", f: "SB/F01", level: "1", room: "103" } });
  busy.show(false);
  assert.equal(ui.get().mapMode, "none");
});

test("another mode picked over the panel stays, and closing twice changes nothing", () => {
  busy.show(true);
  ui.set({ mapMode: "seats" });
  busy.show(false);
  busy.show(false);
  assert.equal(ui.get().mapMode, "seats");
});

test("a link's time is read only for a day that exists", () => {
  assert.deepEqual(readTime("2027-03-04.28"), { date: "2027-03-04", slot: 28 });
  for (const text of ["", "2027-02-31.28", "2027-01-99.28", "2027-03-04.48", "tomorrow"]) assert.equal(readTime(text), null, text);
});
