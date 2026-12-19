import assert from "node:assert/strict";
import { test } from "node:test";
import { asOf, clearedOn, seatLines, seatsOf, type SeatsRow } from "./seats.ts";

// rows of data/seats/2271.json, read 2026-12-11 in Calgary
const row = (status: string, seatsLeft: number | null, waitListed: number | null, waitCapacity: number | null, reserved: SeatsRow["reserved"] = []): SeatsRow =>
  ({ classNbr: "10890", status, seatsLeft, waitListed, waitCapacity, reserved, read: "2026-12-12T00:12:41+00:00" });
const lines = (r: SeatsRow, today = "2026-12-19", cleared: string | undefined = "2027-01-18") => seatLines(seatsOf(r), cleared, today);

test("a full section says how many wait, of how many that can", () => {
  assert.deepEqual(lines(row("Wait List", 0, 12, 75)), ["12 of 75 waiting"]);
  assert.deepEqual(lines(row("Wait List", 0, 0, 75)), ["0 of 75 waiting"]);
  assert.deepEqual(lines(row("Closed", 0, 10, 10)), ["10 of 10 waiting"]);
  assert.deepEqual(lines(row("Closed", 0, 0, 0)), []);
});

test("an open section says its seats, and who waits for them", () => {
  assert.deepEqual(lines(row("Open", 15, 0, 10)), ["15 seats left"]);
  assert.deepEqual(lines(row("Open", 1, 3, 10)), ["1 seat left · 3 of 10 waiting"]);
});

test("a row never contradicts its status or itself", () => {
  assert.deepEqual(lines(row("Closed", 1, 7, 1)), ["7 waiting"]); // MGST 217 03
  assert.deepEqual(lines(row("Wait List", 1, 1, 10)), ["1 of 10 waiting"]); // ECON 481 01
  assert.deepEqual(lines(row("Open", 2, 1, 0)), ["2 seats left · 1 waiting"]); // CHEM 203 03
});

test("a class taught with others says its own queue only", () => {
  assert.deepEqual(lines(row("Wait List", null, 2, null)), ["2 waiting"]); // ACCT 341 T02
  assert.deepEqual(lines(row("Open", null, 0, null)), []);
});

test("a number the source does not give shows nothing", () => {
  assert.deepEqual(lines(row("Open", null, null, null)), []);
  assert.deepEqual(lines(row("Wait List", null, null, 75)), []);
});

test("reserved seats show from their first day to their last", () => {
  const r = row("Open", 15, 0, 10, [{ number: "1", from: "2026/03/01", to: "2026/06/25", seats: "125", description: "Restricted to POLI Majors Only" }]);
  const held = "125 seats reserved until Jun 25: Restricted to POLI Majors Only";
  assert.deepEqual(lines(r, "2026-02-28"), ["15 seats left"]);
  for (const d of ["2026-03-01", "2026-06-25"]) assert.deepEqual(lines(r, d), ["15 seats left", held], d);
  assert.deepEqual(lines(r, "2026-06-26"), ["15 seats left"]);
});

test("the note dates the seats always, the times once they are old", () => {
  assert.equal(asOf(undefined, undefined), "");
  assert.equal(asOf("2026-12-10", undefined), "Times and seats from Dec 10; they may have changed. ");
  assert.equal(asOf(undefined, "2026-12-11"), "Seats and waitlists from Dec 11; they may have changed. ");
  assert.equal(asOf("2026-12-10", "2026-12-11"), "Times from Dec 10, seats and waitlists from Dec 11; they may have changed. ");
});

test("the day read is Calgary's, not UTC's", () => assert.equal(seatsOf(row("Open", 1, 0, 0)).read, "2026-12-11"));

test("numbers of a wait list are gone from the day the registrar clears it", () => {
  const r = row("Open", 1, 3, 10);
  assert.deepEqual(lines(r, "2027-01-17"), ["1 seat left · 3 of 10 waiting"]);
  for (const d of ["2027-01-18", "2027-02-01"]) assert.deepEqual(lines(r, d), ["1 seat left"], d);
  // read after the clearing, or no day printed for it
  assert.deepEqual(lines({ ...r, read: "2027-01-19T18:00:00+00:00" }, "2027-02-01"), ["1 seat left · 3 of 10 waiting"]);
  assert.deepEqual(seatLines(seatsOf(r), undefined, "2027-02-01"), ["1 seat left · 3 of 10 waiting"]);
});

test("the day wait lists are cleared comes from the registrar's entry for that term", () => {
  const text = "All waitlists cleared (purge). Course enrolment becomes first-come, first-served.";
  const other = [{ from: "2026-09-08", text, term: "Fall 2026" }, { from: "2027-01-10", text: "Last day to join a Winter Term course waitlist", term: "Winter 2027" },
    { from: "2027-01-18", text, term: "Winter 2027" }, { from: null, text, term: "Spring 2027" }];
  assert.deepEqual(["Winter 2027", "Spring 2027", "Summer 2027"].map((t) => clearedOn(other, t)), ["2027-01-18", undefined, undefined]);
});
