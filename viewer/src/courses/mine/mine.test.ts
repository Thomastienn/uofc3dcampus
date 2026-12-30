import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Section, SubjectFile, Term } from "../courses.ts";
import { classesIcs } from "./ics.ts";
import { between, dayOf, join, readMine, without, type Row } from "./mine.ts";
import { asksMine, readPaste } from "./paste.ts";

const section = (subject: string, number: string, classNbr: string, name: string, component: string, days: string, start: string, end: string): Section => ({
  subject, number, classNbr, section: name, component, session: "Regular", location: "Main UofC Campus", meetings: [{ days, start, end, from: "2027-01-11", to: "2027-04-13" }],
});
const ACCT = [section("ACCT", "217", "10890", "01", "LEC", "MoWe", "12:30", "13:45"), section("ACCT", "217", "10891", "02", "LEC", "TuTh", "14:00", "15:15"), section("ACCT", "217", "10899", "T01", "TUT", "Fr", "09:00", "09:50")];
const CHEM = [section("CHEM", "201", "20001", "01", "LEC", "MoWeFr", "14:00", "14:50"), section("CHEM", "201", "20005", "B05", "LAB", "Mo", "15:00", "17:50")];
const file = (number: string, list: Section[]) => ({ courses: {}, sections: { [number]: { 2271: list } }, leads: {}, past: {} }) as unknown as SubjectFile;
const KNOWN: Record<string, [string][]> = { ACCT: [["217"], ["301"]], CHEM: [["201"]] }, FILES = { ACCT: file("217", ACCT), CHEM: file("201", CHEM) };
const TERMS = [{ id: "2271", name: "Winter 2027", to: "2027-04-13", fetched: "" }] as Term[];
const read = (text: string) => readPaste(text, KNOWN, FILES, TERMS, ["SH", "ST", "EEEL", "MTH"]);
const got = (text: string) => read(text).found.map((m) => `${m.subject} ${m.number} ${m.nbr} ${m.at ?? "?"}`);

// PeopleSoft's usual list of a student's classes; made up, as the university's own page needs a login
const LIST = `Jo Student 30012345
Winter 2027 | Undergraduate Programs
ACCT 217 - Introductory Financial Accounting
Status\tUnits\tGrading
Enrolled\t3.00\tGraded
Class Nbr\tSection\tComponent\tDays & Times\tRoom\tInstructor\tStart/End Date
10890\t01\tLecture\tMoWe 12:30PM - 1:45PM\tSH 157\tAnn Lee\t2027/01/11 - 2027/04/13
10899\tT01\tTutorial\tFr 9:00AM - 9:50AM\tTBA\tStaff\t2027/01/11 - 2027/04/13
CHEM 201 - General Chemistry
Status\tUnits\tGrading
Enrolled\t3.00\tGraded
20001\t01\tLecture\tMoWeFr 2:00PM - 2:50PM\tST 148\tBo Ray\t2027/01/11 - 2027/04/13
20005\tB05\tLaboratory\tMo 3:00PM - 5:50PM\tEEEL 235\tStaff\t2027/01/11 - 2027/04/13
`;

test("a copied list gives each class with its own building, and nothing else of it", () => {
  assert.deepEqual(got(LIST), ["ACCT 217 10890 SH", "ACCT 217 10899 ?", "CHEM 201 20001 ST", "CHEM 201 20005 EEEL"]);
  assert.doesNotMatch(JSON.stringify(read(LIST)), /Student|30012345|157|Ann|235/);
});

test("without class numbers a class is known by its section, however written", () => {
  assert.deepEqual(got("ACCT 217 - 01\nLecture\n12:30PM - 1:45PM\nSH 157\nCHEM 201 - B05\nLaboratory\n3:00PM - 5:50PM\nEEEL 235"), ["ACCT 217 10890 SH", "CHEM 201 20005 EEEL"]);
  for (const typed of ["acct217 l02", "ACCT 217 LEC 2", "ACCT 217 02-LEC"]) assert.deepEqual(got(typed), ["ACCT 217 10891 ?"], typed);
  assert.deepEqual(got("ACCT 217 L01 SH\nACCT 217 T01"), ["ACCT 217 10890 SH", "ACCT 217 10899 ?"]);
  assert.deepEqual(got("CHEM 201 L01 ST B05"), ["CHEM 201 20001 ST"], "a room is not a lab");
});

test("a dropped course is left out; one with no class found is said", () => {
  assert.deepEqual(got(LIST.replace("Enrolled", "Dropped")), ["CHEM 201 20001 ST", "CHEM 201 20005 EEEL"]);
  assert.deepEqual(read("ACCT 217 and ACCT 301 L01, XYZZ 200"), { found: [], missed: ["ACCT 217", "ACCT 301"] });
});

const rows: Row[] = read(LIST).found.map((m) => ({ m, s: [...ACCT, ...CHEM].find((s) => s.classNbr === m.nbr)! }));
const DATES = { covers: ["2026-08-01", "2027-08-31"], closures: [{ from: "2027-02-15", name: "Family Day" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term break" }], terms: [] } as unknown as AcademicDates;
const at = (today: string, min: number) => { const d = dayOf(rows, DATES, today, min); return d && [d.date, d.list.map((x) => `${x.m.subject} ${x.start}`).join(", "), d.next]; };

test("the day shown is today until its last class ends, then the next with one, past a break, and none after the term", () => {
  const monday = "ACCT 12:30, CHEM 14:00, CHEM 15:00";
  assert.deepEqual(at("2026-12-30", 600), ["2027-01-11", monday, 0]);
  assert.deepEqual(at("2027-01-11", 13 * 60), ["2027-01-11", monday, 0]);
  assert.deepEqual(at("2027-01-11", 13 * 60 + 45), ["2027-01-11", monday, 1]);
  assert.deepEqual(at("2027-01-11", 18 * 60), ["2027-01-13", "ACCT 12:30, CHEM 14:00", 0]);
  assert.deepEqual(at("2027-02-12", 15 * 60), ["2027-02-22", monday, 0]);
  assert.equal(at("2027-04-14", 0), null);
});

test("the time to walk is between two known buildings that differ", () => {
  const { list } = dayOf(rows, DATES, "2027-01-11", 0)!;
  assert.deepEqual([between(list[0], list[1]), between(list[1], list[2]), between(list[2], undefined)], [15, 10, null]);
  assert.equal(between({ ...list[0], end: "13:00" }, list[1]), null, "an hour is no rush");
  assert.equal(between({ ...list[0], m: { ...list[0].m, at: undefined } }, list[1]), null);
  assert.equal(between({ ...list[0], m: { ...list[0].m, at: "ST" } }, list[1]), null);
});

test("saved classes: pasted again they keep a building set by hand, and a broken save is none", () => {
  const a = { term: "2271", subject: "ACCT", number: "217", nbr: "10890", at: "SH" }, b = { ...a, nbr: "10899", at: undefined };
  assert.deepEqual(join([a], [{ term: "2271", subject: "ACCT", number: "217", nbr: "10890" }, b]), [a, b]);
  assert.deepEqual(join([a], [{ ...a, at: "MTH" }]), [{ ...a, at: "MTH" }]);
  assert.deepEqual(without([a, b], a), [b]);
  assert.deepEqual(readMine(() => JSON.stringify([a, { term: 1 }, null])), [a]);
  assert.deepEqual([readMine(() => "{"), readMine(() => null), readMine(() => "{}")], [[], [], []]);
});

test("the calendar file: weekly to the last day, days off left out, a reminder, the building only where known", () => {
  const ics = classesIcs(rows, DATES, (c) => ({ name: `${c} building`, url: `https://x.test/?place=${c}` }), "2026-12-30").replaceAll("\r\n ", "");
  const [acct, tut] = ics.split("BEGIN:VEVENT").slice(1);
  for (const line of ["DTSTART:20270111T123000", "DTEND:20270111T134500", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270413T235900", "EXDATE:20270215T123000,20270217T123000", "SUMMARY:ACCT 217 lecture", "LOCATION:SH building", "TRIGGER:-PT15M"])
    assert.ok(acct.includes(line + "\r\n"), line);
  assert.ok(tut.includes("DTSTART:20270115T090000") && !tut.includes("LOCATION"));
});

test("a search for one's own classes is known from one for any class", () => {
  for (const q of ["my classes", "my class schedule", "import schedule", "My timetable"]) assert.ok(asksMine(q), q);
  for (const q of ["classes", "class schedule", "chemistry courses", "academy class"]) assert.ok(!asksMine(q), q);
});
