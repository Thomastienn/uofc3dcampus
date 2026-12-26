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

test("a card says until when it is closed, what comes in the next week, by door where they differ, and why a day is not listed", () => {
  const ad = [read(row("Secured Dec 24th at 1200 - Jan 4th"), undefined, closureDays(academic))];
  const words = (rows: HoursRow[], today: string, closed = false, until: Date | null = null) => dayOff(rows, today, academic, { state: closed ? "closed" : "open", until });
  assert.deepEqual(words(ad, "2026-12-16"), { unlisted: false, words: [] });
  for (const d of ["2026-12-17", "2026-12-24"]) assert.deepEqual(words(ad, d).words, ["Closed from Dec 24, 12:00 until Jan 4"], d);
  for (const d of ["2026-12-24", "2026-12-25"]) assert.deepEqual(words(ad, d, true), { unlisted: false, words: ["Until Jan 4"] }, d);
  assert.deepEqual(words(ad, "2027-01-04"), { unlisted: true, words: ["Closed until Jan 4"] });
  assert.deepEqual(words(ad, "2027-02-15"), { unlisted: true, words: ["Family Day, university closed"] });
  assert.deepEqual(words([...ad, ...ad], "2026-12-25", true).words.length, 1);
  assert.deepEqual(words([read(row("Secured Dec 25th", undefined, undefined, "North")), read(row("Dec 26th 0800 - 1200", undefined, undefined, "South"))], "2026-12-24").words, ["North: Closed Dec 25", "South: Dec 26: 08:00–12:00"]);
  const doors = [read(row("Regular Hours Dec 28th", undefined, undefined, "Main")), read(row("Secured Dec 24th at 1200 - Jan 4th", undefined, undefined, "Child care"))];
  assert.deepEqual([words(doors, "2026-12-26", true, new Date()).words, words(doors, "2026-12-28").words], [[], ["Child care: Closed from Dec 24, 12:00 until Jan 4"]], "one door opens again sooner");
  const tfdl = [read(row("Secured Dec 24th at 1200 - Jan 4th (No Access)\nJan 2nd/3rd (Card Access Only)"))];
  assert.deepEqual(words(tfdl, "2027-01-02", true).words, ["Until Jan 4"], "the longer closure around it");
  assert.deepEqual(["2027-01-04", "2027-01-05"].map((d) => holidayAhead(ad[0], d)), [true, false]);
});

test("the holiday column in rows like the week's, without the days gone by", () => {
  const kn = read(row("Dec 24th 0600 - 1200\nDec 25/26th Closed\nDec 27th - 29th 0800 - 1830\nJan 1st 0630 - 1945"));
  assert.deepEqual(holidayRows(kn.said!, "2026-12-25").map((r) => `${r.days} ${r.hours}`), ["Dec 25 – 26 Closed", "Dec 27 – 29 08:00–18:30", "Jan 1 06:30–19:45"]);
  assert.deepEqual(rowsSay(read(row("Secured Dec 24th at 1200 - Jan 4th"))), ["From Dec 24, 12:00 until Jan 4 Closed"]);
  assert.deepEqual([dayOff([kn], "2026-12-28", academic, { state: "open", until: null }).words, dayOff([kn], "2026-12-26", academic, { state: "closed", until: null }).words], [["Holiday hours"], []], "the state beside it says the hours, or when it opens");
});
const rowsSay = (r: HoursRow) => holidayRows(r.said!, "2026-12-25").map((x) => `${x.days} ${x.hours}`);
