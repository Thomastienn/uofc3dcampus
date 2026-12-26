import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchAhead, later } from "./later.ts";

const Part = () => null;

test("a part is asked for once, whoever asks", async () => {
  let asked = 0;
  const p = later(async () => (asked++, Part), "never");
  assert.equal(p.settled(), false);
  await Promise.all([p.fetch(), p.fetch()]);
  assert.deepEqual([asked, p.settled()], [1, true]);
});

test("one that failed is not asked for again at once, as React draws it twice, but by the next tap", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let asked = 0, down = true;
  const p = later(async () => { asked++; if (down) throw new TypeError("Failed to fetch"); return Part; }, "never");
  await assert.rejects(p.fetch());
  await assert.rejects(p.fetch());
  assert.deepEqual([asked, p.settled()], [1, true]); // settled: its guard says it failed
  down = false;
  t.mock.timers.tick(1000);
  assert.equal(p.settled(), false);
  await p.fetch();
  assert.deepEqual([asked, p.settled()], [2, true]);
});

test("the background fetch takes one part at a time, and goes on past one that fails", async () => {
  const log: string[] = [];
  const part = (name: string, when?: "lift" | "never") => later(async () => { log.push(name); if (name === "b") throw new Error("404"); return Part; }, when);
  part("a"), part("b"), part("dev", "never"), part("first", "lift"), part("c");
  const wait = async () => void log.push("idle");
  await fetchAhead("lift", wait);
  assert.deepEqual(log.splice(0), ["idle", "first"]);
  await fetchAhead("ready", wait);
  assert.deepEqual(log, ["idle", "a", "idle", "b", "idle", "c"]);
});
