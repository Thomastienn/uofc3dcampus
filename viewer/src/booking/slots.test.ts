import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, calgaryNow, dayLabel, freeByDay, freeLabel, hoursOn, joined, lengthLabel, nextFree, roomState, slotState, soonestFree, week, type Slot } from "./slots.ts";

const slot = (eid: number, h: number, free = true, d = "2026-12-14"): Slot =>
  ({ eid, start: `${d} ${String(h).padStart(2, "0")}:00:00`, end: `${d} ${String(h + 1).padStart(2, "0")}:00:00`, free });

test("calgaryNow is Calgary wall-clock time (UTC-6 in winter and summer), whatever the device's zone", () => {
  assert.equal(calgaryNow(new Date("2026-12-11T05:30:00Z")), "2026-12-10 23:30:00");
  assert.equal(calgaryNow(new Date("2026-07-01T05:30:09Z")), "2026-06-30 23:30:09");
  assert.equal(calgaryNow(new Date("2026-12-11T06:00:00Z")), "2026-12-11 00:00:00"); // midnight is 00, not 24
});

test("week is today and the next 6 days, across a month end and a DST change", () => {
  assert.deepEqual(week("2026-12-28 23:59:00"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.equal(addDays("2026-03-07", 2), "2026-03-09");
  assert.equal(dayLabel("2026-12-11", "2026-12-11"), "Today");
  assert.equal(dayLabel("2026-12-12", "2026-12-11"), "Tomorrow");
  assert.equal(dayLabel("2026-12-13", "2026-12-11"), "Sun, Dec 13");
});

test("slotState: begun is past, taken or held here is booked", () => {
  const now = "2026-12-14 10:20:00";
  assert.equal(slotState(slot(1, 10), now), "past");
  assert.equal(slotState(slot(1, 9, false), now), "past");
  assert.equal(slotState(slot(1, 11), now), "free");
  assert.equal(slotState(slot(1, 11, false), now), "booked");
  const mine = [{ eid: 1, start: "2026-12-14 11:00:00", end: "2026-12-14 13:00:00" }];
  assert.equal(slotState(slot(1, 12), now, mine), "booked"); // second hour of a 2 h booking
  assert.equal(slotState(slot(1, 13), now, mine), "free");
  assert.equal(slotState(slot(2, 12), now, mine), "free"); // another item
});

test("nextFree: 2 h only when the same item's next hour is free", () => {
  const now = "2026-12-14 08:00:00";
  const slots = [slot(1, 10), slot(1, 11), slot(2, 12), slot(1, 12, false), slot(1, 14)];
  assert.equal(nextFree(slots, slots[0], now)?.start, "2026-12-14 11:00:00");
  assert.equal(nextFree(slots, slots[1], now), undefined); // 12:00 taken; item 2's free 12:00 does not count
  assert.equal(nextFree(slots, slots[4], now), undefined); // 15:00 not offered
  assert.equal(nextFree(slots, slots[0], now, [{ eid: 1, start: slots[1].start, end: slots[1].end }]), undefined);
});

test("lengthLabel: one or two slots, on hours or half hours", () => {
  const half = { ...slot(1, 10), end: "2026-12-14 10:30:00" };
  assert.deepEqual([lengthLabel(slot(1, 10), 1), lengthLabel(slot(1, 10), 2)], ["1 h", "2 h"]);
  assert.deepEqual([lengthLabel(half, 1), lengthLabel(half, 2)], ["30 min", "1 h"]);
});

test("soonestFree and freeLabel: the item's first free hour not yet begun, today or later in the week", () => {
  const now = "2026-12-14 10:20:00";
  const slots = [slot(1, 15, true, "2026-12-16"), slot(1, 10), slot(1, 12, false), slot(2, 11), slot(1, 13)];
  assert.equal(soonestFree(slots, 1, now)?.start, "2026-12-14 13:00:00"); // 10:00 has begun, 12:00 taken, 2 is another item
  assert.equal(freeLabel(soonestFree(slots, 1, now), now), "Free today 13:00");
  const mine = [{ eid: 1, start: "2026-12-14 13:00:00", end: "2026-12-14 14:00:00" }];
  assert.equal(freeLabel(soonestFree(slots, 1, now, mine), now), "Next free Wed, Dec 16 15:00");
  assert.equal(freeLabel(soonestFree(slots, 3, now), now), "No free hour this week");
});

test("joined: free hours in a row as one, split by a taken one", () => {
  const day = freeByDay([slot(1, 10), slot(1, 12), slot(1, 11), slot(1, 13, false), slot(2, 13), slot(1, 14)], 1, "2026-12-14 10:20:00").get("2026-12-14")!;
  assert.deepEqual(joined(day), ["11:00–13:00", "14:00–15:00"]);
  assert.deepEqual(joined([]), []);
});

test("hoursOn: whole hours round what is left of a day, taken ones too, to its midnight", () => {
  const now = "2026-12-14 10:20:00", slots = [slot(1, 9), slot(1, 11, false), slot(2, 14), slot(1, 8, true, "2026-12-15")];
  assert.deepEqual(hoursOn(slots, "2026-12-14", now), [11 * 60, 15 * 60]);
  assert.deepEqual(hoursOn([{ eid: 1, start: "2026-12-14 21:30:00", end: "2026-12-14 22:00:00", free: true }, { eid: 1, start: "2026-12-14 23:00:00", end: "2026-12-15 00:00:00", free: true }], "2026-12-14", now), [21 * 60, 1440]);
  assert.equal(hoursOn(slots, "2026-12-16", now), null);
});

test("roomState for the rest of today: any later hour free, all taken, or none left", () => {
  const now = "2026-12-14 10:20:00";
  assert.equal(roomState([slot(1, 17, false), slot(2, 18, true)], [1, 2], now), "free");
  assert.equal(roomState([slot(1, 11, false), slot(2, 12, false), slot(3, 12, true)], [1, 2], now), "booked"); // 3 is not in the room
  assert.equal(roomState([slot(1, 10), slot(1, 9)], [1], now), "closed"); // begun or past
  assert.equal(roomState([], [1], now), "closed");
  assert.equal(roomState([{ eid: 1, start: "2026-12-15 11:00:00", end: "2026-12-15 12:00:00", free: true }], [1], now), "closed"); // tomorrow
});

test("freeByDay: one item's free slots under their day, soonest first; past, taken and held ones out", () => {
  const at = (eid: number, day: number, h: number, free = true) => ({ eid, start: `2026-12-${day} ${h}:00:00`, end: `2026-12-${day} ${h + 1}:00:00`, free });
  const slots = [at(1, 16, 10), at(1, 14, 15), at(1, 14, 13), at(1, 14, 10), at(1, 15, 11, false), at(2, 15, 12), at(1, 14, 17)];
  const got = freeByDay(slots, 1, "2026-12-14 11:00:00", [at(1, 14, 17)]);
  assert.deepEqual([...got].map(([d, s]) => [d, s.map((x) => x.start.slice(11, 13))]), [["2026-12-14", ["13", "15"]], ["2026-12-16", ["10"]]]);
  assert.equal(freeByDay(slots, 3, "2026-12-14 11:00:00").size, 0);
});
