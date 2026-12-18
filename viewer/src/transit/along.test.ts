import assert from "node:assert/strict";
import { test } from "node:test";
import campus from "../../../data/transit/campus.json" with { type: "json" };
import schedule from "../../../data/transit/trips.json" with { type: "json" };
import { path, sample } from "../life/movers/path.ts";
import { at, drift, eased, hold, motion, when, type Shape } from "./along.ts";
import { scheduled } from "./read.ts";

/** 2 km due east with stops a, b, c at 500, 800 and 1500 m. */
const LINE: Shape = { p: path([0, 0, 1000, 0, 2000, 0]), stops: { a: [500], b: [800], c: [1500] } };
const trip = { on: 1000, off: 1300, stops: [["a", 1060, 1060, 0], ["b", 1120, 1150, 0], ["c", 1240, 1240, 0]] as [string, number, number, number][] };

test("a bus is at each stop at its time, halts there, and is off the map outside its run", () => {
  const m = motion(LINE, trip);
  assert.equal(at(m, 900), 0);
  assert.equal(at(m, 1060), 500);
  assert.equal(at(m, 1064), 500); // a short halt though the feed gives none
  assert.equal(at(m, 1120), 800);
  assert.equal(at(m, 1149), 800);
  assert.equal(at(m, 1240), 1500);
  assert.equal(at(m, 1400), 2000);
});

test("stops in the same whole minute are passed in order, none jumped to", () => {
  const m = motion(LINE, { on: 1000, off: 1180, stops: [["a", 1060, 1060, 0], ["b", 1060, 1060, 0], ["c", 1120, 1120, 0]] });
  const atB = when(m, 800)[0];
  assert.ok(atB > 1070 && atB < 1100, `b at ${atB}`);
  assert.equal(at(m, 1120), 1500);
});

test("every bus trip of the schedule moves forward only, never over 25 m/s by more than its braking", () => {
  const shapes = Object.fromEntries(Object.entries(campus.shapes as unknown as Record<string, { pts: number[]; stops: Record<string, number[]> }>)
    .map(([id, s]) => [id, { p: path(s.pts), stops: s.stops }]));
  const seen = new Set<string>(), o = [0, 0, 0, 0];
  for (const [id, row] of Object.entries(schedule.trips as unknown as Record<string, (string | number)[]>)) {
    const key = row.slice(8).join() + row[3] + row[6];
    if (String(row[0]).startsWith("201") || seen.has(key)) continue;
    seen.add(key);
    const s = scheduled(row), shape = shapes[row[3]], m = motion(shape, { ...s, stops: s.stops.map(([, stop, a, d]) => [stop, a, d, null]) });
    for (let i = 1; i < m.halts.length; i++) assert.ok(m.halts[i].arr >= m.halts[i - 1].dep && m.halts[i].s > m.halts[i - 1].s, `${id}: halt ${i}`);
    const inside = s.stops.filter(([, stop]) => !shape.stops[stop].every((a) => a === 0)).length;
    assert.ok(m.halts.length - 1 >= inside, `${id}: ${inside} stops, ${m.halts.length} halts`);
    let last = 0;
    for (let t = s.on; t <= s.off + 60; t += 5) {
      const x = at(m, t);
      assert.ok(x >= last && x - last <= 5 * 50, `${id}: ${last} to ${x} m in 5 s`);
      last = x;
    }
    // the stops sit by their place on the shape
    for (const [, stop] of s.stops) {
      const [, , , , x, z] = (campus.stops as unknown as Record<string, [string, string, number, number, number, number]>)[stop];
      assert.ok(shape.stops[stop].some((a) => (sample(shape.p, a, o), Math.hypot(o[0] - x, o[1] - z) < 60)), `${id}: stop ${stop}`);
    }
  }
  assert.ok(seen.size > 100);
});

test("drift: the clock shift that puts the bus at its fix, 0 where the fix agrees or says nothing", () => {
  const m = motion(LINE, trip);
  assert.equal(drift(m, 803, 4, 1130), 0); // halted at b, GPS a little off
  const late = drift(m, 600, 5, 1130); // still 200 m short of b, where it should be
  assert.ok(late < -10 && Math.abs(at(m, 1130 + late) - 600) <= 15.1, `${late}`);
  const early = drift(m, 1300, -5, 1130);
  assert.ok(early > 10 && Math.abs(at(m, 1130 + early) - 1300) <= 15.1, `${early}`);
  assert.equal(drift(m, 1000, 300, 1130), 0); // on a detour
  assert.equal(at(m, 1010 + drift(m, -400, 0, 1010)), 0); // not on the map yet, though due
  assert.equal(at(m, 1290 + drift(m, 2400, 0, 1290)), 2000); // gone already
});

test("drift: a bus waiting at the start of its line is not sent off early", () => {
  const m = motion({ ...LINE, stops: { start: [0], ...LINE.stops } }, { ...trip, stops: [["start", 700, 1010, 0], ...trip.stops] });
  assert.equal(drift(m, 6, 3, 800), 0);
  assert.equal(at(m, 1009), 0);
});

test("drift: where the line comes by twice, the pass the bus should be on", () => {
  const loop: Shape = { p: path([0, 0, 1000, 0, 1000, 10, 0, 10]), stops: {} };
  const m = motion(loop, { on: 0, off: 201, stops: [] });
  assert.ok(Math.abs(at(m, 150 + drift(m, 480, 3, 150)) - 1530) <= 16); // nearer the first pass, but it is on the way back
});

test("eased: a bus catches up or falls back without reversing; one far off is put there", () => {
  const m = motion(LINE, trip), target = drift(m, 600, 0, 1130);
  let shift = 0, last = at(m, 1010);
  for (let t = 1011; t < 1300; t++) {
    shift = eased(shift, target, 1);
    const s = at(m, t + shift);
    assert.ok(s >= last);
    last = s;
  }
  assert.equal(shift, target);
  assert.equal(eased(0, 400, 1), 400);
});

test("hold: a new prediction does not move the bus", () => {
  const m = motion(LINE, trip), s = at(m, 1100), later = motion(LINE, { ...trip, stops: trip.stops.map(([id, a, d, l]) => [id, a + 60, d + 60, l]) });
  assert.ok(Math.abs(at(later, 1100 + hold(later, s, 1100, 0)) - s) < 0.5);
});
