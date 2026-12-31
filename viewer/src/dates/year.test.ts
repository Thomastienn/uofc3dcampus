import assert from "node:assert/strict";
import { test } from "node:test";
import { isOn, monthDay, nextOf, spans, type Window } from "./year.ts";

const NOW = "2026-12-30", twelfths = (ws: Window[], today = NOW) => spans(ws, today).map(({ start, end }) => [start * 12, end * 12].map((x) => Math.round(x * 100) / 100));

test("a month and a day are read as printed, and a month alone is its first or last day", () => {
  assert.deepEqual(["October 15", "Oct. 1", "Sept. 30 for fall disbursement", "March 1"].map((t) => monthDay(t)), ["10-15", "10-01", "09-30", "03-01"]);
  assert.deepEqual([monthDay("September"), monthDay("February", "last"), monthDay("October", "last")], ["09-01", "02-28", "10-31"]);
  assert.equal(monthDay("By nomination"), undefined);
});

test("the line runs from this month on, a twelfth to each", () => {
  assert.deepEqual(twelfths([{ from: "10-01", to: "10-31" }, { from: "01-01", to: "01-31" }]), [[10, 11], [1, 2]]);
  assert.deepEqual(twelfths([{ from: "12-01", to: "12-31" }]), [[0, 1]]);
  assert.deepEqual(spans([{ to: "10-15" }], NOW).map((s) => s.point), [true]);
});

test("a window that is on from last year goes on at the line's end", () => {
  assert.deepEqual(twelfths([{ from: "10-01", to: "03-31" }]), [[0, 4], [10, 12]]);
  for (const [from, to] of [["01-01", "12-31"], ["09-01", "08-31"]]) assert.deepEqual(twelfths([{ from, to }], "2027-02-03"), [[0, 12]]);
});

test("a window is on between its days, over New Year too, and never where its start is not known", () => {
  assert.equal(isOn({ from: "10-01", to: "03-01" }, NOW), true);
  assert.equal(isOn({ from: "10-01", to: "12-01" }, NOW), false);
  assert.equal(isOn({ to: "12-31" }, NOW), false);
  assert.equal(isOn({ from: "12-30", to: "12-30" }, NOW), true);
});

test("the next window is the one on now, else the soonest to come", () => {
  const next = (...ws: Window[]) => nextOf(ws.map((window) => ({ window })), NOW)?.window;
  assert.deepEqual(next({ from: "10-01", to: "10-31" }, { from: "02-01", to: "02-28" }), { from: "02-01", to: "02-28" });
  assert.deepEqual(next({ from: "01-05", to: "01-10" }, { from: "07-01", to: "01-15" }), { from: "07-01", to: "01-15" });
  assert.equal(next(), undefined);
});
