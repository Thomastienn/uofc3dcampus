import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "./academic.ts";
import { closureDays } from "./academic.ts";
import { stateAt } from "./closed.ts";
import { datesOf, dayOff, holidayAhead, holidayRows } from "./dated.ts";
import { campusIso, fromCampusIso, type HoursRow } from "./hours.ts";

// December 2026's list: the 24th is a Thursday, Jan 4 a Monday
const row = (holiday: string | undefined, regular = "M-F 0600-2200", weekend = "Sat/Sun Secured", door: string | null = null): HoursRow => ({ place: "X", door, regular, weekend, holiday });
const academic = { covers: ["2026-08-24", "2027-08-22"], breaks: [], terms: [],
  closures: [{ from: "2026-12-25", to: "2026-12-31", name: "Holiday observance" }, { from: "2027-01-01", name: "New Year’s Day" }, { from: "2027-02-15", name: "Family Day" }] } as unknown as AcademicDates;
const read = (r: HoursRow, updated: string | null = "Updated December 2026", closures: string[] = []): HoursRow => ({ ...r, ...datesOf(r, updated, closures) });
/** The state and when it changes, "open 24T12:00". */
const say = (rows: HoursRow[], iso: string) => { const s = stateAt(rows, fromCampusIso(iso)); return s.until ? `${s.state} ${campusIso(s.until).slice(8)}` : s.state; };
const on = (holiday: string, ...at: string[]) => at.map((iso) => say([read(row(holiday, undefined, "Sat/Sun 0630-1900"))], iso));

test("secured from noon to a day the list may or may not mean: that last day is unknown", () => {
  assert.deepEqual(on("Secured Dec 24th at 1200 - Jan 4th", "2026-12-23T22:30", "2026-12-24T05:00", "2026-12-24T11:00", "2026-12-24T12:00", "2026-12-25T10:00", "2027-01-03T10:00", "2027-01-04T10:00", "2027-01-05T10:00"),
    ["closed 24T06:00", "closed 24T06:00", "open 24T12:00", "closed", "closed", "closed", "unknown", "open 05T22:00"]);
  // no doubt where the week has that day secured anyway
  assert.equal(say([read(row("Secured Jan 1st - 3rd"))], "2027-01-03T10:00"), "closed 04T06:00");
});

test("the last day of a secured range is secured when the next line starts the day after", () => {
  const cdc = "Secured Dec 25th - 27th\nRegular Hours Dec 28th - 31st\nSecured Jan 1st - 3rd";
  assert.deepEqual(on(cdc, "2026-12-26T10:00", "2026-12-27T10:00", "2026-12-28T10:00"), ["closed 28T06:00", "closed 28T06:00", "open 28T22:00"]);
  assert.deepEqual(on("Secured Dec 25th - 28th\nDec 29th - 31st 0630 - 1900\nSecured Jan 1st - Jan 4th", "2026-12-28T10:00", "2026-12-31T18:59", "2026-12-31T19:00"), ["closed 29T06:30", "open 31T19:00", "closed"]);
});

test("single days, hours on each day of a range, and Closed", () => {
  const kn = "Dec 24th 0600 - 1200\nDec 25/26th Closed\nDec 27th - 29th 0800 - 1830\nDec 30th - 31st 0700 - 1930\nJan 1st 0630 - 1945\nJan 2nd 0630 - 2230\nJan 3rd 0630 - 2030";
  assert.deepEqual(on(kn, "2026-12-24T11:00", "2026-12-25T10:00", "2026-12-26T10:00", "2026-12-28T10:00", "2026-12-28T19:00", "2026-12-30T07:00", "2027-01-01T19:44", "2027-01-04T07:00"),
    ["open 24T12:00", "closed 27T08:00", "closed 27T08:00", "open 28T18:30", "closed 29T08:00", "open 30T19:30", "open 01T19:45", "open 04T22:00"]);
  assert.deepEqual(on("Dec 24th 0800 - 1700\nDec 25/26th Secured\nDec 27th -31st 1000 - 1500\nJan 2nd - 10th 0800 - 2200", "2026-12-26T11:00", "2026-12-31T14:00", "2027-01-10T21:00"), ["closed 27T10:00", "open 31T15:00", "open 10T22:00"]);
  assert.deepEqual(on("Dec 24th 0600-1200\nDec 27th - Dec 31st 0600 - 2130\nJan 1st 0530 - 2200 (back to regular hours)", "2026-12-24T12:00", "2026-12-31T21:00", "2027-01-01T05:30"), ["closed 25T06:00", "open 31T21:30", "open 01T22:00"]);
  const april = read(row("Secured April 3rd & April 6th", undefined, "Sat/Sun 0630-1900"), "Updated April 2026");
  assert.deepEqual(["2026-04-03T10:00", "2026-04-04T10:00", "2026-04-06T10:00"].map((t) => say([april], t)), ["closed 04T06:30", "open 04T19:00", "closed 07T06:00"]);
});

test("notes in brackets, a card access note alone, a loading dock and words with no date", () => {
  assert.deepEqual(on("Secured Dec 24th at 1200 - Jan 4th (No Access)\nJan 2nd/3rd (Card Access Only)", "2026-12-28T10:00", "2027-01-02T10:00", "2027-01-04T10:00"), ["closed", "closed", "unknown"]);
  assert.deepEqual(on("Secured Dec 24th at 1200 - Jan 2nd\nLoading Dock Secured Dec 24th at 1200 - Jan 4th", "2026-12-28T10:00", "2027-01-02T10:00", "2027-01-03T10:00"), ["closed", "unknown", "open 03T19:00"]);
  for (const words of ["Secured 24Hrs", "Regular Hours"]) assert.equal(on(words, "2026-12-28T10:00")[0], "open 28T22:00");
});

test("a week not understood is still closed on the dates the list names", () => {
  const rc = [read(row("Secured Dec 19th - Jan 4th", "Secured 24Hrs with event exceptions", "Secured 24Hrs with event exceptions"))];
  assert.deepEqual(["2026-12-18T10:00", "2026-12-20T10:00", "2027-01-04T10:00"].map((t) => say(rc, t)), ["unknown", "closed", "unknown"]);
});

test("one line not understood and the whole column is unread", () => {
  for (const bad of ["Dec 26th by appointment", "Dec 45th Secured", "Secured", "Dec 24th", "Dec 26th 1500 - 1000", "Secured Jan 4th - Dec 24th - 26th"])
    assert.deepEqual([on(`Secured Dec 25th\n${bad}`, "2026-12-25T10:00")[0], read(row(`Secured Dec 25th\n${bad}`)).said], ["open 25T22:00", undefined], bad);
  assert.equal(read(row("Secured Dec 25th"), null).said, undefined, "a list with no date: no year");
});

test("a university closure the list has no word for is unknown, unless the week has it secured", () => {
  const closures = closureDays(academic);
  assert.deepEqual([closures.length, closures[0], closures.at(-1)], [9, "2026-12-25", "2027-02-15"]);
  const r = read(row("Regular Hours Dec 28th"), "Updated December 2026", closures);
  assert.deepEqual(["2026-12-25T10:00", "2026-12-26T10:00", "2026-12-28T10:00", "2027-02-15T10:00", "2027-02-14T10:00", "2027-02-16T10:00"].map((t) => say([r], t)), ["unknown", "closed 28T06:00", "open 28T22:00", "unknown", "closed", "open 16T22:00"]);
  assert.equal(say([read(row("anything", undefined, undefined), undefined, closures)], "2027-02-15T10:00"), "unknown", "an unread column too");
});

test("a card says a closure ahead, until when the one it is in lasts, by door where they differ, and why a day is not listed", () => {
  const doors = (...rows: HoursRow[]) => (iso: string) => { const at = fromCampusIso(iso); return dayOff(rows, at, academic, stateAt(rows, at)); };
  const ad = doors(read(row("Secured Dec 24th at 1200 - Jan 4th"), undefined, closureDays(academic)));
  assert.deepEqual(ad("2026-12-16T10:00"), { unlisted: false, words: [] });
  for (const t of ["2026-12-17T10:00", "2026-12-24T05:00", "2026-12-24T11:59"]) assert.deepEqual(ad(t).words, ["Closed from Dec 24, 12:00 until Jan 4"], t);
  for (const t of ["2026-12-24T12:00", "2026-12-25T10:00", "2027-01-03T23:00"]) assert.deepEqual(ad(t), { unlisted: false, words: ["Until Jan 4"] }, t);
  assert.deepEqual(ad("2027-01-04T10:00"), { unlisted: true, words: ["May still be closed"] }, "the list does not say if it opens that day");
  assert.deepEqual(ad("2027-02-15T10:00"), { unlisted: true, words: ["Family Day, university closed"] });

  const cdc = doors(read(row("Secured Dec 25th - 27th\nRegular Hours Dec 28th - 31st\nSecured Jan 1st - 3rd", undefined, undefined, "Main")), read(row("Secured Dec 24th at 1200 - Jan 4th", undefined, undefined, "Child care")));
  assert.deepEqual(cdc("2026-12-26T10:00").words, [], "the state says when the first door opens");
  assert.deepEqual(cdc("2026-12-29T10:00").words, ["Main: Closed from Jan 1 until Jan 3", "Child care: Closed until Jan 4"]);

  const hmrb = doors(read(row("Dec 29th - 31st 0630 - 1900\nSecured Jan 1st - Jan 4th")));
  for (const t of ["2026-12-30T10:00", "2026-12-31T20:00"]) assert.deepEqual(hmrb(t).words, ["Closed from Jan 1 until Jan 4"], "a closure ahead goes before today's own hours");

  const kn = doors(read(row("Dec 25/26th Closed\nDec 27th - 29th 0800 - 1830")));
  assert.deepEqual(["2026-12-24T10:00", "2026-12-26T10:00", "2026-12-28T10:00"].map((t) => kn(t).words), [["Closed Dec 25 – 26"], [], ["Holiday hours"]]);
  const tfdl = doors(read(row("Secured Dec 24th at 1200 - Jan 4th (No Access)\nJan 2nd/3rd (Card Access Only)")));
  assert.deepEqual(tfdl("2027-01-02T10:00").words, ["Until Jan 4"], "the longer closure around it");
});

test("the holiday column in rows like the week's, with its notes and without the days gone by", () => {
  const rows = (holiday: string) => holidayRows(read(row(holiday)).said!, "2026-12-25").map((r) => `${r.days} ${r.hours}`);
  assert.deepEqual(rows("Dec 24th 0600 - 1200\nDec 25/26th Closed\nDec 27th - 29th 0800 - 1830\nJan 1st 0630 - 1945"), ["Dec 25 – 26 Closed", "Dec 27 – 29 08:00–18:30", "Jan 1 06:30–19:45"]);
  assert.deepEqual(rows("Secured Dec 24th at 1200 - Jan 4th (No Access)\nJan 2nd/3rd (Card Access Only)"), ["From Dec 24, 12:00 until Jan 4 Closed (No Access)", "Jan 2 – 3 Closed (Card Access Only)"]);
  const ad = read(row("Secured Dec 24th at 1200 - Jan 4th"));
  assert.deepEqual(["2027-01-04", "2027-01-05"].map((d) => holidayAhead(ad, d)), [true, false]);
});
