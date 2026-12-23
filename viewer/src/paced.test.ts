import assert from "node:assert/strict";
import { test } from "node:test";
import { atOnce, LetGo, paced, type Pace } from "./paced.ts";

const busy = (ms: number) => { for (const t = performance.now(); performance.now() - t < ms; ); };
function* work(log: number[], n = 12) {
  for (let i = 0; i < n; i++) {
    busy(2);
    log.push(i);
    yield;
  }
  return log.length;
}

test("paced work gives the same as at once, in several turns", async () => {
  const log: number[] = [];
  assert.equal(await paced(work(log), {}, "turns"), atOnce(work([])));
  assert.deepEqual(log, [...Array(12).keys()]);
  const turns = performance.getEntriesByName("turns");
  assert.ok(turns.length > 2, `${turns.length} turns`);
});

test("work let go of stops at its next pause and never ends", async () => {
  const pace: Pace = {}, log: number[] = [];
  log.push = (i) => (pace.gone = i > 3, Array.prototype.push.call(log, i));
  await assert.rejects(paced(work(log, 1000), pace, "t"), LetGo);
  assert.ok(log.length > 3 && log.length < 20, `${log.length}`);
});
