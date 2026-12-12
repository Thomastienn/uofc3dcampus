import assert from "node:assert/strict";
import { test } from "node:test";
import { campusClock, campusIso, fromCampusIso, today, todayLines, week, type HoursRow } from "./hours.ts";

const row = (regular: string, weekend: string, door: string | null = null): HoursRow => ({ place: "X", door, regular, weekend });
const MON = 1, THU = 4, FRI = 5, SAT = 6, SUN = 0, NOON = 12 * 60;

test("today's line from the printed strings, and whether it is open now", () => {
  const ad = row("M-F 0600-1900", "Sat/Sun Secured");
  assert.deepEqual(today(ad, MON, NOON), { text: "Open today 06:00-19:00", open: true });
  assert.deepEqual(today(ad, FRI, 19 * 60), { text: "Open today 06:00-19:00", open: false }, "closed from the closing minute");
  assert.deepEqual(today(ad, FRI, 5 * 60 + 59), { text: "Open today 06:00-19:00", open: false });
  assert.deepEqual(today(ad, SAT, NOON), { text: "Secured today", open: false });
  assert.deepEqual(today(row("M-F 0700-1900", "Sat/Sun 0830-1630"), SUN, NOON), { text: "Open today 08:30-16:30", open: true });
  assert.deepEqual(today(row("Secured 24Hrs", "Secured 24Hrs"), MON, NOON), { text: "Secured today", open: false });
});

test("split days, and the PDF's dropped Th: M- and Tu- end on Thursday", () => {
  const eeel = row("M-F 0600-2200", "Sat 0600-1700, Sun Secured");
  assert.equal(today(eeel, SAT, NOON).text, "Open today 06:00-17:00");
  assert.equal(today(eeel, SUN, NOON).text, "Secured today");
  const kn = row("M- 0530-2230, Fri 0530-2100", "Sat/Sun 0730-1800");
  assert.equal(today(kn, THU, NOON).text, "Open today 05:30-22:30");
  assert.equal(today(kn, FRI, NOON).text, "Open today 05:30-21:00");
  const pp = row("Tu- 0730-1615", "Fri-Mon Secured");
  assert.equal(today(pp, MON, NOON).text, "Secured today", "Fri-Mon wraps over the weekend");
  assert.equal(today(pp, 2, NOON).text, "Open today 07:30-16:15");
  assert.equal(today(pp, FRI, NOON).text, "Secured today");
});

test("a string not understood shows as printed, never half-read; so does a day the row does not name", () => {
  const sb = row("Inner Core M-F 0600-1900\nOuter Core M-F 0600-2200", "Sat/Sun 0600-1900 (outer core only)");
  assert.equal(week(sb), null);
  assert.deepEqual(today(sb, MON, NOON), { text: "Inner Core M-F 0600-1900 · Outer Core M-F 0600-2200 · Sat/Sun 0600-1900 (outer core only)", open: null });
  assert.equal(today(row("Secured 24Hrs with event exception", "sSecured 24Hrs with event exceptions"), MON, NOON).open, null);
  const dtc = row("M- 0645-2000, Fri 0645-1800", "Sat 0730-1700");
  assert.equal(today(dtc, SAT, NOON).text, "Open today 07:30-17:00");
  assert.deepEqual(today(dtc, SUN, NOON), { text: "M- 0645-2000, Fri 0645-1800 · Sat 0730-1700", open: null });
});

test("doors with different hours list one by one; the same hours make one line", () => {
  const pf = [row("M-F 0600-2200", "Sat 0600-1700, Sun Secured"), row("M-F 0600-2200", "Sat 0600-1700, Sun Secured", "Nursing"), row("M-F 0830-1630", "Sat/Sun Secured", "SAPL")];
  assert.deepEqual(todayLines(pf, MON, NOON).map((l) => `${l.door}: ${l.text}`),
    ["Building: Open today 06:00-22:00", "Nursing: Open today 06:00-22:00", "SAPL: Open today 08:30-16:30"]);
  assert.deepEqual(todayLines(pf, SUN, NOON), [{ door: null, text: "Secured today", open: false }]);
});

test("the campus clock is Calgary's, wherever the device is", () => {
  assert.deepEqual(campusClock(new Date("2026-12-10T19:30:00Z")), { day: 4, min: 12 * 60 + 30 }); // Thursday 12:30 MST
  assert.deepEqual(campusClock(new Date("2026-07-05T05:59:00Z")), { day: 6, min: 23 * 60 + 59 }); // Saturday 23:59 MDT
});

test("campus wall time to and from a moment, both sides of daylight saving", () => {
  assert.equal(campusIso(new Date("2026-12-10T19:30:00Z")), "2026-12-10T12:30");
  assert.equal(fromCampusIso("2026-12-10T12:30").toISOString(), "2026-12-10T19:30:00.000Z"); // MST, UTC-7
  assert.equal(fromCampusIso("2026-07-04T23:59").toISOString(), "2026-07-05T05:59:00.000Z"); // MDT, UTC-6
  assert.equal(fromCampusIso("2026-03-08T03:30").toISOString(), "2026-03-08T09:30:00.000Z", "just after the spring switch (02:00 MST to 03:00 MDT)");
});
