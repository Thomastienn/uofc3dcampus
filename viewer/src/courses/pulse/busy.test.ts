import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Term } from "../courses.ts";
import { barsAt, busyTerm, countedLevel, guessWhy, lastBusy, levelAt, levelsAt, loadBusy, nextClasses, onDay, otherTerm, shows, timeFor, whenAt, type Busy } from "./busy.ts";
import { HALVES, OPENS } from "./pulse.ts";

/** The files as they are now, of whatever terms those are, and the first. */
const BUSY = new URL("../../../../data/busy/", import.meta.url);
const files: Busy[] = readdirSync(BUSY).sort().map((f) => JSON.parse(readFileSync(new URL(f, BUSY), "utf8"))), file = files[0];
const B: Busy = { ...file, term: "2271", from: "2027-01-11", to: "2027-04-13" };
const dates: AcademicDates = { formatVersion: 1, source: "", fetched: "2026-12-19", credits: [], covers: ["2026-08-24", "2027-08-22"], closures: [{ from: "2027-02-15", name: "Family Day" }],
  breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }], terms: [{ name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }, { name: "Spring 2027", classes: ["2027-05-03", null], exams: ["2027-06-18", "2027-06-22"] }] };
/** Campus time, UTC-6 all year. */
const at = (iso: string, picked?: { date: string; slot: number }) => whenAt(B, dates, new Date(`${iso}:00-06:00`), picked);
const TUESDAY = "2027-01-19";
/** A place at its busiest all week. */
const FULL = Array(5).fill("9".repeat(HALVES));

test("the map shows now, whatever the day and hour", () => {
  for (const [iso, date, slot] of [["2027-01-19T10:50", TUESDAY, 21], ["2027-01-19T03:10", TUESDAY, 6], ["2027-01-19T23:59", TUESDAY, 47], ["2026-12-30T14:00", "2026-12-30", 28], ["2027-05-01T12:00", "2027-05-01", 24]] as const) {
    const { date: d, slot: s, live } = at(iso);
    assert.deepEqual([d, s, live], [date, slot, true], iso);
  }
});

test("a place is quiet while no classes are on, and by its guess while they are", () => {
  const level = (iso: string) => levelAt(FULL, at(iso));
  assert.equal(level("2027-01-19T10:50"), 2, "a class day");
  for (const [iso, why] of [["2026-12-30T14:00", "holidays"], ["2027-01-06T12:00", "between terms"], ["2027-02-15T12:00", "Family Day"], ["2027-02-17T12:00", "term break"], ["2027-01-23T12:00", "a Saturday"], ["2027-01-19T07:59", "before 8:00"], ["2027-01-19T22:00", "after 22:00"], ["2027-04-14T12:00", "between classes and exams"]])
    assert.equal(level(iso), 0, why);
});

test("a day the timetable says nothing of is not known, not quiet", () => {
  for (const [iso, why] of [["2027-04-20T12:00", "final exams"], ["2027-05-05T12:00", "a term this file has no classes of"], ["2027-09-10T12:00", "after the dates known"]])
    assert.equal(levelAt(FULL, at(iso)), undefined, why);
});

test("a picked time takes the place of now", () => {
  const { date, slot, live } = at("2026-12-30T14:00", { date: TUESDAY, slot: 23 });
  assert.deepEqual([date, slot, live], [TUESDAY, 23, false]);
  assert.equal(levelAt(FULL, at("2026-12-30T14:00", { date: TUESDAY, slot: 23 })), 2);
});

test("a card offers the next weekday with classes, at its busiest", () => {
  const next = (today: string) => nextClasses(B, dates, today);
  assert.deepEqual(next("2026-12-30"), { date: B.from, slot: B.peaks[0] });
  assert.deepEqual(next("2027-01-23"), { date: "2027-01-25", slot: B.peaks[0] }, "from a Saturday");
  assert.deepEqual(next("2027-02-15"), { date: "2027-02-22", slot: B.peaks[0] }, "over the term break");
  assert.equal(next("2027-05-01"), null, "after the term");
});

test("a digit is a level", () => {
  const days = ["036".padEnd(HALVES, "9"), ...FULL.slice(1)];
  assert.deepEqual([0, 1, 2, 3].map((i) => levelAt(days, at("2027-01-18T12:00", { date: "2027-01-18", slot: OPENS + i }))), [0, 1, 2, 2]);
});

test("a building's card has the bar picked, else now's, else the busiest", () => {
  const days = Array(5).fill("0249".padEnd(HALVES, "1")), bar = (...a: Parameters<typeof at>) => { const { now, peak, i } = barsAt(days, at(...a)); return { now, peak, i }; };
  assert.deepEqual(bar(`${TUESDAY}T08:40`), { now: 1, peak: 3, i: 1 });
  assert.deepEqual(bar(`${TUESDAY}T08:40`, { date: TUESDAY, slot: OPENS + 9 }), { now: 1, peak: 3, i: 9 });
  assert.deepEqual(bar(`${TUESDAY}T07:00`), { now: -1, peak: 3, i: 3 }, "no bar for the night");
  assert.deepEqual(bar("2027-01-24T12:00", { date: "2027-01-25", slot: OPENS + 2 }), { now: -1, peak: 3, i: 2 }, "another day");
});

test("any day can be picked: at its busiest, or at the time picked before", () => {
  assert.deepEqual(onDay(B, dates, "2027-03-04"), { date: "2027-03-04", slot: B.peaks[3] });
  assert.deepEqual(onDay(B, dates, "2027-03-04", 30), { date: "2027-03-04", slot: 30 });
  assert.equal(levelAt(FULL, at("2026-12-30T23:10", onDay(B, dates, "2027-03-04"))), 2, "months ahead, picked in the night");
  for (const date of ["2027-02-17", "2027-03-06", "2026-12-31"]) assert.equal(onDay(B, dates, date).slot, 24, date);
});

test("the panel shows a day from today to the guess's last, and lets go of any other a link has", () => {
  const on = (date: string, last?: string, next?: string) => shows(date, "2026-12-30", last, next);
  assert.deepEqual(["2026-12-29", "2026-12-30", "2027-03-04", "2027-04-13", "2027-04-14"].map((d) => on(d, "2027-04-13", "2027-01-11")), [false, true, true, true, false]);
  assert.deepEqual(["2027-01-11", "2027-01-12"].map((d) => on(d, undefined, "2027-01-11")), [true, false], "no guess");
  assert.deepEqual(["2026-12-30", "2027-01-11"].map((d) => on(d)), [true, false], "nothing loaded");
  assert.ok(on("2027-05-04", lastBusy(TERMS)), "a link into the term after");
});

/** The index's terms in March: winter with a few classes into May, spring with its guess, and summer without one yet. */
const TERMS = ([["2271", "2027-01-11", "2027-05-21", "2027-04-13"], ["2273", "2027-05-03", "2027-06-18", "2027-06-15"], ["2275", "2027-06-28", "2027-08-20", undefined]] as const)
  .map(([id, from, to, busy]): Term => ({ id, name: id, from, to, fetched: "2027-03-01", enrolment: true, busy }));

test("the day picked says the term, while the day it is now keeps its own", () => {
  const by = (date: string) => busyTerm(TERMS, date)?.id;
  assert.deepEqual(["2027-03-02", "2027-04-13", "2027-04-14", "2027-05-04", "2027-06-15"].map(by), ["2271", "2271", "2273", "2273", "2273"]);
  assert.equal(by("2027-07-05"), "2273", "over all of them, the last there is");
  assert.equal(busyTerm([TERMS[2]], "2027-07-05"), undefined);
  assert.equal(lastBusy(TERMS), "2027-06-15");
  const other = (date: string, near = "2271") => otherTerm(TERMS, date, near);
  assert.deepEqual(["2027-03-02", "2027-04-13", "2027-04-20", "2027-05-04"].map((d) => other(d)), [undefined, undefined, undefined, "2273"], "exams are still winter's");
  assert.equal(other("2027-05-04", "2273"), undefined);
});

test("a day in the next term loads that term's guess, one in this term still loads this one's, each once", async (t) => {
  const asked: string[] = [], answers: Record<string, unknown> = { "/course_index.json": { credits: [], terms: TERMS }, "/busy/2271.json": { ...B, credits: [] }, "/busy/2273.json": { ...B, term: "2273", credits: [] } };
  let down = true;
  t.mock.method(globalThis, "fetch", async (url: string) => { asked.push(url); if (down && url.includes("2273")) throw new Error("offline"); return Response.json(answers[url]); });
  assert.equal(await loadBusy("2027-05-04"), null, "the network is down");
  down = false;
  const ids = await Promise.all(["2027-03-02", "2027-05-04", "2027-04-13", "2027-06-15"].map(async (d) => (await loadBusy(d))?.term));
  assert.deepEqual(ids, ["2271", "2273", "2271", "2273"]);
  assert.deepEqual(asked, ["/course_index.json", "/busy/2273.json", "/busy/2271.json", "/busy/2273.json"]);
});

test("a building's card follows a time picked on the day it has, now too, and waits for another day's guess", () => {
  const today = "2027-01-19", now = { date: today, time: null }, noon = { date: today, slot: 24 }, later = { date: "2027-05-10", slot: 20 };
  assert.equal(timeFor(now, today, noon), noon);
  assert.equal(timeFor({ date: today, time: noon }, today, null), null); // back to now
  assert.equal(timeFor(now, later.date, later), null);
  assert.equal(timeFor({ date: later.date, time: later }, later.date, later), later);
});

test("the library's own fresh count takes the place of a guess", () => {
  const row = (depth: number, percent: number) => ({ name: "", status: "", depth, percent }), count = (...rows: ReturnType<typeof row>[]) => ({ at: 0, stamp: "", rows });
  assert.equal(countedLevel(count(row(0, 60), row(1, 100), row(0, 20)), 1), 1, "the floors' average, not their areas'");
  assert.deepEqual([0, 33, 34, 66, 67, 100].map((p) => countedLevel(count(row(0, p)), 1)), [0, 0, 1, 1, 2, 2]);
  assert.equal(countedLevel(count(row(0, 60)), 60 * 60e3), undefined, "an hour old");
  assert.equal(countedLevel(count(row(1, 60)), 1), undefined, "no floors named");
  assert.equal(countedLevel(null), undefined);
  const when = at(`${TUESDAY}T10:50`), days = Array(5).fill("7".repeat(HALVES)), guessed = { ...B, buildings: { ST: { days, odds: days } } };
  assert.deepEqual(levelsAt(guessed, when), { ST: 2 });
  assert.deepEqual(levelsAt(guessed, when, 1), { ST: 2, TFDL: 1 });
  assert.deepEqual(levelsAt(guessed, at("2027-04-20T12:00")), {}, "final exams");
});

test("every place in a file has its five whole days, and a hall its floor and its way", () => {
  const whole = (days: string[]) => days.length === 5 && days.every((d) => /^\d{28}$/.test(d));
  for (const file of files) {
    assert.ok(Object.keys(file.buildings).length > 5 && file.halls.length > 50, "a spring term has fewer than a winter, not none");
    for (const [id, b] of Object.entries(file.buildings)) assert.ok(whole(b.days) && whole(b.odds), id);
    for (const h of file.halls) assert.ok(whole(h.days) && file.floors[h.floor] && h.at.length >= 4 && h.at.length % 2 === 0 && [1, 2, 3].includes(h.wide), JSON.stringify(h));
    assert.ok(file.peaks.length === 5 && file.peaks.every((s) => s >= OPENS && s < OPENS + HALVES));
    assert.ok(file.from < file.to);
  }
});

test("the guess beats saying the same level all day by far, and says how often it was right", () => {
  for (const [s, least] of [[file.tested.buildings, 0.1], [file.tested.halls, 0.25]] as const) assert.ok(s.right > 0.6 && s.right > s.same + least, JSON.stringify(s));
  assert.match(guessWhy(file), /the same \d in 10 times for buildings and \d in 10 for halls/);
  const none = { ...file, buildings: { MSC: { days: FULL, odds: Array(5).fill("0".repeat(HALVES)) }, ST: { days: FULL, odds: FULL } } };
  assert.match(guessWhy(none, "MSC"), /cannot test the guess here\.$/);
  assert.match(guessWhy(none, "ST"), /in 10 for halls\.$/);
});
