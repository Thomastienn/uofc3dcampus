import assert from "node:assert/strict";
import { test } from "node:test";
import { changes, compare } from "./history.ts";

test("terms in a row with the same grade are one line, newest first, and the title says how far the final went", () => {
  const same = { final: 40, tests: 60 }, now = { final: 25, tests: 50, labs: 25 };
  assert.deepEqual(changes([{ term: "Winter 2027", mixes: [now] }, { term: "Fall 2026", mixes: [same] }, { term: "Winter 2026", mixes: [{ tests: 60, final: 40 }] }]), {
    title: "The final was worth 25 to 40% over 3 terms",
    runs: [{ name: "Winter 2027", say: "Final 25%", final: 0.25, rest: "Tests 50%, labs 25%" }, { name: "Winter 2026 to Fall 2026", say: "Final 40%", final: 0.4, rest: "Tests 60%" }],
  });
});

test("a grade that never changed, or is known of one term, says nothing", () => {
  const mixes = [{ final: 40, tests: 60 }];
  assert.equal(changes([{ term: "Fall 2026", mixes }, { term: "Fall 2025", mixes }]), null);
  assert.equal(changes([{ term: "Fall 2026", mixes }]), null);
});

test("the title when the final stayed, came or went; sections that differ give a range", () => {
  const over = (...mixes: Record<string, number>[][]) => changes(mixes.map((m, i) => ({ term: `Fall ${2026 - i}`, mixes: m })))!;
  assert.equal(over([{ final: 40, tests: 60 }], [{ final: 40, labs: 60 }]).title, "The final stayed 40% and the rest changed over 2 terms");
  assert.equal(over([{ tests: 100 }], [{ final: 40, tests: 60 }]).title, "The final went between none and 40% over 2 terms");
  const { say, rest } = over([{ final: 30, tests: 70 }, { final: 40, tests: 50, labs: 10 }], [{ tests: 100 }]).runs[0];
  assert.deepEqual([say, rest], ["Final 30 to 40%", "Tests 50 to 70%, labs 0 to 10%"]);
});

test("a final is set beside the usual one only with enough courses to call it usual", () => {
  assert.equal(compare(40, { final: 30, of: 4, none: 0 }), null);
  const usual = { final: 30, of: 20, none: 3 }, title = (n: number, u = usual) => compare(n, u)!.title;
  assert.deepEqual([title(40), title(30), title(20), title(0), title(40, { ...usual, final: 0 })],
    ["The final is worth more than usual", "The final is worth as much as usual", "The final is worth less than usual", "No final, where one is usual", "A final, where most have none"]);
  assert.equal(title(0, { ...usual, final: 0 }), "No final, like most of them");
  assert.deepEqual([title(0, { final: 10, of: 20, none: 10 }), title(40, { final: 10, of: 20, none: 10 })], Array(2).fill("Half of them have no final"));
  assert.equal(compare(40, usual)!.none, "3 of the 20 have no final.");
});
