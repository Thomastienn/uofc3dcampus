import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { campusIso, fromCampusIso } from "../../campus/facts/hours/hours.ts";
import { path, schedule } from "./path.ts";
import { busiest, busKind, departures, headway, period, reach, timed, type Timetable } from "./timetable.ts";

const at = fromCampusIso; // on campus, wherever this runs; 2026-12-02 is a Wednesday, 12-05 a Saturday, 12-06 a Sunday

test("periods: weekday peaks, midday and evening; Saturday day and evening; Sunday; none 1:00 to 5:00", () => {
  const p = (d: string) => period(at(d));
  assert.deepEqual(["06:29", "06:30", "08:29", "08:30", "15:59", "16:00", "17:59", "18:00", "00:30", "01:00", "04:59", "05:00"]
    .map((h) => p(`2026-12-02T${h}`)), [1, 0, 0, 1, 1, 2, 2, 3, 3, -1, -1, 1]);
  assert.deepEqual(["12:00", "18:00", "03:00"].map((h) => p(`2026-12-05T${h}`)), [4, 5, -1]);
  assert.deepEqual(["08:00", "20:00"].map((h) => p(`2026-12-06T${h}`)), [6, 6]);
});

test("headways at twice real life, by route and period", () => {
  assert.equal(headway("9", at("2026-12-02T17:00")), 300); // 10 min PM peak, halved
  assert.equal(headway("MO", at("2026-12-02T12:00")), 330);
  assert.equal(headway("108", at("2026-12-05T12:00")), 1350);
  assert.equal(headway("104", at("2026-12-06T12:00")), 900); // not in the table: 30 min
  assert.equal(headway("9", at("2026-12-02T03:00")), 0);
  assert.equal(busiest("MO"), 210);
});

test("bus kinds by fleet share: mostly Nova CNG, MAX Orange mostly artics", () => {
  const count = (ref: string) => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) n[busKind(ref, (i + 0.5) / 1000)] = (n[busKind(ref, (i + 0.5) / 1000)] ?? 0) + 1;
    return n;
  };
  assert.deepEqual(count("9"), { bus_nova_cng: 501, bus_xd40: 197, bus_d40lf: 176, bus_nova: 126 });
  assert.deepEqual(count("MO"), { bus_xd60_front: 600, bus_nova_cng: 400 });
  assert.equal(busKind("8", 0.999), "bus_nova");
});

// Wednesday Dec 2 to Friday Dec 4, the Thursday a holiday: weekdays 8:00, 8:20 and 0:30 the night after; the holiday 9:00
const TT: Timetable = { from: "2026-12-02", days: "aba", lines: [
  { ref: "9", to: "9 Chinook Station", at: [51.078, -114.13], times: { a: [480, 500, 1470], b: [540] } },
  { ref: "9", to: "9 Dalhousie Station", at: [51.078, -114.13], times: { ab: [600] } }] };
/** What sets off in the minutes from one time to another, two minutes before it is due at the stop, as "day HH:MM". */
const off = (from: string, to: string, line = TT.lines[0]) => departures(TT, line, 120e3, 600e3, 0, at(from).getTime(), at(to).getTime())
  .map((t) => campusIso(new Date(t))).map((d) => `${+d.slice(8, 10)} ${d.slice(11)}`);

test("a run sets off by the timetable, none after the night's last one, a holiday as the feed says", () => {
  assert.deepEqual(off("2026-12-02T07:57", "2026-12-02T07:58"), ["2 07:58"]);
  assert.deepEqual(off("2026-12-02T07:58", "2026-12-02T08:17"), []); // sent once
  assert.deepEqual(off("2026-12-02T08:00", "2026-12-02T23:59"), ["2 08:18"]);
  assert.deepEqual(off("2026-12-03T00:00", "2026-12-03T00:45"), ["3 00:28"]); // Wednesday's last, past midnight
  assert.deepEqual(off("2026-12-03T00:28", "2026-12-03T08:57"), []);
  assert.deepEqual(off("2026-12-03T08:00", "2026-12-03T23:00"), ["3 08:58"]);
});

test("headways where the timetable does not reach: other days, lines it lacks", () => {
  assert.deepEqual(off("2026-12-05T08:00", "2026-12-05T08:20"), ["5 08:10", "5 08:20"]);
  assert.deepEqual(off("2026-12-01T08:00", "2026-12-01T08:10"), ["1 08:10"]);
  assert.equal(departures(TT, undefined, 0, 600e3, 0.5, at("2026-12-02T08:00").getTime(), at("2026-12-02T09:00").getTime()).length, 6);
  assert.equal(departures(null, undefined, 0, 0, 0, at("2026-12-02T03:00").getTime(), at("2026-12-02T04:00").getTime()).length, 0);
});

test("a drawn line finds its own way of the timetable, and how long its runs take to the stop", () => {
  const p = path([-500, 5, 500, 5]), by = timed(TT, "9", "Dalhousie Station", p)!;
  assert.equal(by.line, TT.lines[1]);
  assert.ok(Math.abs(by.s - 500) < 1);
  assert.equal(timed(TT, "9", "Dalhousie Station", path([-500, 90, 500, 90])), undefined); // the stop is not on it
  assert.equal(timed(TT, "8", "Dalhousie Station", p), undefined);
  const run = schedule(p.len, [], 10, 1, 0), t = reach(run, by.s);
  assert.ok(Math.abs(run.at(t) - 500) < 6);
});

test("the timetable file: a letter a day, and every line's times in order", () => {
  const tt = JSON.parse(readFileSync(new URL("../../../../data/transit_timetable.json", import.meta.url), "utf8")) as Timetable & { to: string };
  assert.equal(tt.days.length, Math.round((Date.parse(tt.to) - Date.parse(tt.from)) / 864e5) + 1);
  for (const l of tt.lines) for (const [days, times] of Object.entries(l.times)) {
    assert.ok([...days].every((d) => tt.days.includes(d)));
    assert.ok(times.length && times.every((m, i) => m >= (times[i - 1] ?? 0) && m < 1740), `${l.ref} to ${l.to}`);
  }
  assert.deepEqual(tt.lines.filter((l) => l.ref === "201").map((l) => l.to), ["Tuscany", "Somerset-Bridlewood"]);
});
