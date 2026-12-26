import assert from "node:assert/strict";
import { test } from "node:test";
import { byPlace, label, say, whenSay } from "./list.ts";

test("say: the user is one of the count", () => {
  assert.equal(say({ what: "lost", n: 1 }, false), "1 person got lost here");
  assert.equal(say({ what: "lost", n: 6 }, false), "6 people got lost here");
  assert.equal(say({ what: "lost", n: 1 }, true), "You got lost here");
  assert.equal(say({ what: "lost", n: 2 }, true), "You and 1 other got lost here");
  assert.equal(say({ what: "lost", n: 6 }, true), "You and 5 others got lost here");
  assert.equal(label("nap"), "Fell asleep here");
});

test("byPlace: the place with the latest first, its own by how many", () => {
  const row = (place: string, what: "lost" | "nap", n: number) => ({ place, what, n, day: "2026-12-26" });
  assert.deepEqual(byPlace([row("TFDL", "lost", 1), row("ES", "nap", 9), row("TFDL", "nap", 4)]).map(([p, rs]) => [p, rs.map((r) => r.n)]), [["TFDL", [4, 1]], ["ES", [9]]]);
});

test("whenSay", () => {
  assert.equal(whenSay("2026-12-26", "2026-12-26"), "today");
  assert.equal(whenSay("2026-12-25", "2026-12-26"), "yesterday");
  assert.match(whenSay("2026-12-03", "2026-12-26"), /Dec\.? 3$/);
  assert.match(whenSay("2025-12-03", "2026-12-26"), /2025/);
});
