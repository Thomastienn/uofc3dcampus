import assert from "node:assert/strict";
import { test } from "node:test";
import { gapSay, leaveBy, legsOf, nextUp, onDay, readDay, type Entry } from "./day.ts";

const e = (start: string, end: string, more: Partial<Entry> = {}): Entry =>
  ({ id: start + end, days: [1], start, end, label: "", place: { name: "MS 211", key: "MS/F02/211" }, ...more });

test("a break against the walk: time to spare, just enough, late", () => {
  assert.deepEqual(gapSay(10, 7), { say: "10 min break, 7 min walk", verdict: "3 min to spare", state: "ok" });
  assert.deepEqual(gapSay(10, 10), { say: "10 min break, 10 min walk", verdict: "Just enough time", state: "tight" });
  assert.deepEqual(gapSay(10, 12), { say: "10 min break, 12 min walk", verdict: "You would be about 2 min late", state: "late" });
  assert.equal(gapSay(80, 5).say, "1 h 20 min break, 5 min walk");
});

test("entries that touch or overlap", () => {
  assert.deepEqual(gapSay(0, 7), { say: "No break, 7 min walk", verdict: "You would be about 7 min late", state: "late" });
  assert.deepEqual(gapSay(-20, 5), { say: "Overlaps by 20 min, 5 min walk", verdict: "25 min late if you stay to the end", state: "late" });
  assert.deepEqual(gapSay(0, 0), { say: "No break, same place", verdict: "", state: "ok" });
});

test("no verdict without a known walk", () => assert.deepEqual(gapSay(10, null), { say: "10 min break", verdict: "" }));

test("a day lists by start, and a long entry over a short one is where the next walk starts", () => {
  const long = e("09:00", "12:00"), short = e("10:00", "10:50"), after = e("13:00", "14:00"), other = e("08:00", "09:00", { days: [2] });
  const day = onDay([after, other, short, long], 1);
  assert.deepEqual(day, [long, short, after]);
  assert.deepEqual(legsOf(day), [{ from: long, to: short, free: -120 }, { from: long, to: after, free: 60 }]);
  assert.deepEqual(legsOf(day.slice(0, 1)), []);
  assert.deepEqual(legsOf([]), []);
});

test("the next entry and when to leave for it", () => {
  const a = e("09:00", "09:50"), b = e("10:00", "10:50"), day = [a, b];
  assert.equal(nextUp(day, 10 * 60 + 1), null); // the last one is on
  assert.equal(nextUp([], 0), null);
  assert.deepEqual(nextUp(day, 8 * 60), { next: a, before: undefined });
  const up = nextUp(day, 9 * 60 + 30)!;
  assert.deepEqual(up, { next: b, before: a });
  assert.deepEqual(leaveBy(up, 7, 9 * 60 + 30), { at: 9 * 60 + 53, late: 0 });
  assert.deepEqual(leaveBy(up, 12, 9 * 60 + 30), { at: 9 * 60 + 50, late: 2 }); // not before the first one ends
  assert.deepEqual(leaveBy(up, 7, 9 * 60 + 58), { at: 9 * 60 + 58, late: 5 });
});

test("saved entries: what cannot be read is left out, the rest stays", () => {
  const good = e("09:00", "09:50");
  assert.deepEqual(readDay(JSON.stringify([good])), [good]);
  for (const bad of [null, "", "nope", "{}", "null", "[null,1,\"x\",{}]"]) assert.deepEqual(readDay(bad), []);
  const bads = [{ ...good, start: "9:00" }, { ...good, end: "08:00" }, { ...good, end: "24:10" }, { ...good, days: [] }, { ...good, days: [9, "1"] }, { ...good, days: 3 }, { ...good, id: 4 }];
  assert.deepEqual(readDay(JSON.stringify([...bads, good])), [good]);
  assert.deepEqual(readDay(JSON.stringify([{ ...good, place: { name: 3 }, label: 7, days: [3, 1, 1] }])), [{ ...good, place: null, label: "", days: [1, 3] }]);
});
