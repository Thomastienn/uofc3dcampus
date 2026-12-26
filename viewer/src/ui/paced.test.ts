import assert from "node:assert/strict";
import { test } from "node:test";
import { paced } from "./paced.ts";
import { ui } from "./store.ts";

/** Frames drawn by hand, and a listener that counts. */
function setup(busy: () => boolean) {
  const frames: (() => void)[] = [], seen: string[] = [];
  const off = paced(ui.subscribe, busy, (f) => frames.push(f))(() => seen.push(ui.get().loading));
  return { seen, off, waiting: () => frames.length, frame: () => frames.splice(0).forEach((f) => f()) };
}

test("while the campus loads, several writes tell React once, on the next frame, with the last of them", () => {
  const { seen, off, waiting, frame } = setup(() => true);
  for (const loading of ["a", "b", "c"]) {
    ui.set({ loading });
    assert.equal(ui.get().loading, loading); // the store has it at once
  }
  assert.deepEqual([seen, waiting()], [[], 1]);
  frame();
  assert.deepEqual(seen, ["c"]);
  ui.set({ loading: "d" });
  frame();
  assert.deepEqual(seen, ["c", "d"]);
  off();
});

test("once it has loaded, or in a tap, React is told before set() returns", () => {
  let busy = true;
  const { seen, off, frame } = setup(() => busy);
  ui.set({ loading: "a" });
  busy = false;
  ui.set({ loading: "b" });
  assert.deepEqual(seen, ["b"]);
  frame(); // the one still waiting changes nothing
  assert.deepEqual(seen, ["b", "b"]);
  off();
});

test("nobody is told after leaving, not by a frame still to come either", () => {
  const { seen, off, frame } = setup(() => true);
  ui.set({ loading: "a" });
  off();
  frame();
  ui.set({ loading: "" });
  assert.deepEqual(seen, []);
});
