import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { about, applicationOf, asksAwards, closing, daysOf, findAwards, FILTERS, isOpen, isPast, most, noForm, pageOf, paragraphs, pickedText, priceOf, readPicked, startOf, whoOf, windowOf, type Application, type Award, type AwardsFile, type Picked } from "./list.ts";

const TODAY = "2026-12-28";
const awards: Award[] = [
  { id: "any", name: "Open Bursary", value: "$500", type: ["Bursary"] },
  { id: "eng", name: "Bridge Scholarship", value: "up to $5500", type: ["Scholarship"], faculties: ["Engineering"], years: ["3rd", "4th"], about: ["For a student who likes concrete"] },
  { id: "arts", name: "Concrete Poetry Prize", value: "Varies", type: ["Prize"], faculties: ["Arts"], residency: ["Domestic"] },
  { id: "old", name: "Gone Scholarship", value: "$9,000", type: ["Scholarship"], closes: "2024-04-07" },
  { id: "ind", name: "Law Bursary", value: "$1,000 - $2,000", type: ["Bursary"], special: ["Indigenous students"] },
];
const ids = (q: string, picked: Picked = {}) => findAwards(awards, q, picked, TODAY).map((a) => a.id);

test("every award is listed, the largest first, and those whose day is over last", () => assert.deepEqual(ids(""), ["eng", "ind", "any", "arts", "old"]));
test("a pick keeps the awards open to all of it, after those that name it", () => {
  assert.deepEqual(ids("", { faculties: "Engineering" }), ["eng", "ind", "any", "old"]);
  assert.deepEqual(ids("", { years: "1st" }), ["ind", "any", "arts", "old"]);
  assert.deepEqual(ids("", { residency: "International", faculties: "Arts" }), ["ind", "any", "old"]);
});
test("a type or a group picked lists only its own", () => {
  assert.deepEqual(ids("", { type: "Bursary" }), ["ind", "any"]);
  assert.deepEqual(ids("", { special: "Indigenous students" }), ["ind"]);
});
test("an award for some majors, its faculty not given, comes after those for all", () => {
  const film: Award = { id: "film", name: "Film Prize", value: "$9,999", majors: ["FILM"] };
  assert.deepEqual(findAwards([film, ...awards], "", { faculties: "Engineering" }, TODAY).map((a) => a.id), ["eng", "ind", "any", "film", "old"]);
});
test("bursary narrows to bursaries, scholarship to nothing", () => {
  assert.deepEqual(ids("bursaries"), ["ind", "any"]);
  assert.deepEqual(ids("law bursary"), ["ind"]);
  assert.deepEqual(ids("bursary", { type: "Prize" }), ["arts"]);
  assert.deepEqual(["scholarships", "Bursaries", " law awards "].map(startOf), ["", "Bursaries", "law awards"]);
});
test("nobody is said to be nominated unless the page says so", () => {
  const of = (apply?: string) => noForm({ ...awards[0], apply });
  assert.equal(of("Athletic Awards - No application required"), "No application needed");
  assert.equal(of("Convocation - June Nominated Awards - No application required"), "By nomination");
  assert.equal(of("My UCalgary Portal: Law Awards"), undefined);
});
test("words find an award by its name first, then by whom it is for", () => {
  assert.deepEqual(ids("concrete"), ["arts", "eng"]);
  assert.deepEqual(ids("scholarships for engineering"), ["eng"]);
});
test("a search asks for awards by name of the thing", () => {
  for (const q of ["scholarships", "engineering scholarship", "bursary", "financial aid", "awards"]) assert.equal(asksAwards(q), true, q);
  for (const q of ["reward", "aid", "financial engineering", "schol"]) assert.equal(asksAwards(q), false, q);
  assert.deepEqual(about("scholarships for engineering students"), ["engineering"]);
});
test("the most an award pays", () => assert.deepEqual(["up to $5500", "$1,000 - $2,000", "Varies", "$1,234.50"].map(most), [5500, 2000, null, 1234.5]));
test("a price is the most it pays, one way, with what that alone would get wrong", () => {
  const of = (value: string) => { const { pays, notes } = priceOf(value); return [pays, ...notes].filter(Boolean).join(" | "); };
  for (const [value, say] of Object.entries({
    "$500": "$500", "up to $5500": "$5,500 | at most", "Up to $5,500": "$5,500 | at most", "up tp $2,900": "$2,900 | at most", "$250.00": "$250", "$1,234.50": "$1,234.50",
    "$7500 (Renewable)": "$7,500 | renewable", "up to $11,500 (renewable)": "$11,500 | at most | renewable", "$5000 (non renewable)": "$5,000", "$15,000 (Renewable) and Mentorship": "$15,000 | renewable",
    "$5,000 USD": "$5,000 | US dollars", "up to $1250 U.S.": "$1,250 | at most | US dollars", "€1,000": "€1,000",
    "$14,000 or $28,000/year": "$28,000 | a year | at most", "up to $7,000/year": "$7,000 | a year | at most", "$1,000 - $1,500": "$1,500 | at most", "$30,000; $25,000 (Renewable)": "$30,000 | at most | renewable",
    "$1,000 (minimum)": "$1,000 | or more", "Variable (minimum of $2000)": "$2,000 | or more", "T & F to a max of $4,000": "$4,000 | at most", "Tuition & fees to $10,000 max.": "$10,000 | at most",
    "up to $1000 and Medal": "$1,000 | at most", "Medal, $50 & 1-year membership": "$50",
    "Variable": "Varies", "Variab": "Varies", "Varies": "Varies", "Gold Medal": "Gold Medal", "Up to max of tuition and fees": "Up to tuition and fees", "Tuition and fees": "Tuition and fees", "": "Not given",
  })) assert.equal(of(value), say, value);
});
test("an award goes with the application that covers it", () => {
  const all = [{ who: "", name: "Continuing Undergraduate Awards" }, { who: "", name: "Faculty of Law Awards" }, { who: "", name: "Prestige Awards" }, { who: "", name: "Cumming School of Medicine Elective Awards" }], of = (apply?: string) => applicationOf({ ...awards[0], apply }, all)?.name;
  assert.equal(of("My UCalgary Portal: Continuing Undergraduate Awards"), "Continuing Undergraduate Awards");
  assert.equal(of("My UCalgary Portal: Law Awards"), "Faculty of Law Awards");
  assert.equal(of("My UCalgary Portal: Undergraduate Continuing Awards"), "Continuing Undergraduate Awards");
  assert.equal(of("My UCalgary Portal: High School Prestige Awards"), "Prestige Awards");
  assert.equal(of("My UCalgary Portal: Medical Elective Awards"), "Cumming School of Medicine Elective Awards");
  assert.equal(of("Undergraduate Nominated - Continuing Students"), undefined);
  assert.equal(of(), undefined);
});
test("an award the calendar has a row for by name goes with that row, whatever its page calls the application", () => {
  const all = ["Continuing Undergraduate Awards", "Jason Lang Scholarship", "Student Peer Assistance Bursaries"].map((name) => ({ who: "", name })), of = (name: string, apply?: string) => applicationOf({ ...awards[0], name, apply }, all)?.name;
  assert.equal(of("Jason Lang Scholarships", "My UCalgary Portal: Alberta Student Aid Awards"), "Jason Lang Scholarship");
  assert.equal(of("Jason Lang Scholarships", "My UCalgary Portal: Continuing Undergraduate Awards"), "Jason Lang Scholarship");
  assert.equal(of("Student Peer Assistance Undergraduate Bursary", "My UCalgary Portal: Undergraduate Bursary"), "Student Peer Assistance Bursaries");
});

const form = (open: string | undefined, close: string | undefined, name = "Law Awards"): Application => ({ who: "", name, open, close });
test("an application's days are a window of any year, which the later of two last days ends", () => {
  assert.deepEqual(daysOf(form("Oct. 1", "March 1")), { window: { from: "10-01", to: "03-01" }, open: "Oct. 1", last: "March 1", more: "" });
  const days = (open: string, close: string) => { const { window, last, more } = daysOf(form(open, close))!; return [`${window.from} ${window.to}`, last, more]; };
  assert.deepEqual(days("July 1", "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement"), ["07-01 01-15", "Jan. 15", "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement"]);
  assert.deepEqual(days("Oct. 1", "Oct. 30 - Fall Selection Jan. 30 - Winter Selection"), ["10-01 01-30", "Jan. 30", "Oct. 30 - Fall Selection Jan. 30 - Winter Selection"]);
  assert.deepEqual(days("Dec. 1", "May 1 Entering JD students must apply for awards by Apr. 1 to be considered"), ["12-01 05-01", "May 1", "Entering JD students must apply for awards by Apr. 1 to be considered"]);
  assert.deepEqual(days("Oct. 1", "April 30 or until funds are exhausted, whichever earlier"), ["10-01 04-30", "April 30", "Or until funds are exhausted, whichever earlier"]);
  assert.deepEqual(days("Sept. 1 Apply by completing the online application form .", "Aug. 31"), ["09-01 08-31", "Aug. 31", ""]);
  assert.deepEqual([windowOf(form(undefined, "Dec. 1")), windowOf(form("Oct. 1", undefined)), windowOf(form("Oct. 1", "To be set"))], [undefined, undefined, undefined]);
});
test("one can apply for an award until its own last day, or while the application that covers it is open", () => {
  const at = (a: Partial<Award>, today: string, ...all: Application[]) => isOpen({ ...awards[0], ...a }, all, today);
  assert.deepEqual(["2027-04-05", "2027-04-06"].map((d) => at({ closes: "2027-04-05" }, d)), [true, false]);
  assert.deepEqual(["2026-12-30", "2027-02-15"].map((d) => at({ closes: "2027-04-05", apply: "External Award - Deadline: April 5, 2027 (Application Open: February 15, 2027)" }, d)), [false, true]);
  const law = form("Dec. 1", "May 1");
  assert.deepEqual(["2026-11-30", "2026-12-01", "2027-02-03", "2027-05-01", "2027-05-02"].map((d) => at({ apply: "My UCalgary Portal: Law Awards" }, d, law)), [false, true, true, true, false]);
  for (const apply of [undefined, "External Award", "Undergraduate Nominated - Continuing Students", "Athletic Awards - No application required"]) assert.equal(at({ apply }, TODAY, law), false, apply);
});
test("a link keeps Open now with the filters, and nothing else it does not know", () => {
  assert.equal(pickedText({ faculties: "Arts", years: "1st", open: true }), "Arts,1st,Open now");
  assert.deepEqual([readPicked("Arts,1st,Open now"), readPicked("Open now"), readPicked("Nope,1st"), readPicked()], [{ faculties: "Arts", years: "1st", open: true }, { open: true }, { years: "1st" }, {}]);
  assert.equal(pickedText({ open: false }), "");
});
test("a row says when an award closes, a day of its own by how near it is and a printed one as it is", () => {
  const say = (a: Partial<Award>, close?: string) => closing({ id: "x", name: "x", value: "", ...a }, close ? [{ who: "", name: "Law Awards", close }] : [], TODAY);
  assert.deepEqual(say({ closes: "2026-12-30" }), { say: "Closes Wed, Dec 30", state: "soon" });
  assert.deepEqual(say({ closes: "2027-04-05" }), { say: "Closes Mon, Apr 5, 2027", state: undefined });
  assert.deepEqual(say({ closes: "2024-04-07" }), { say: "Closed Sun, Apr 7, 2024", state: "past" });
  assert.equal(say({ apply: "Law Awards" }, "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement").say, "Closes Sept. 30 or Jan. 15");
  assert.equal(say({ apply: "Law Awards" }, "Oct. 30 - Fall Selection Jan. 30 - Winter Selection").say, "Closes Oct. 30 or Jan. 30");
  assert.equal(say({ apply: "Law Awards" }, "May 1 Entering JD students must apply for awards by Apr. 1 to be considered").say, "Closes May 1, earlier for some");
  assert.equal(say({ apply: "Law Awards" }, "April 30 or until funds are exhausted, whichever earlier").say, "Closes April 30 or sooner");
  assert.equal(say({ apply: "Athletic Awards - No application required" }).say, "No application needed");
  assert.equal(say({}).say, undefined);
  const at = (today: string) => closing({ ...awards[0], apply: "Law Awards" }, [form("Dec. 1", "May 1")], today).state;
  assert.deepEqual(["2027-04-16", "2027-04-17", "2027-05-01", "2027-05-02"].map(at), [undefined, "soon", "soon", undefined]);
});
test("whom an award is for, in the words of the filters, without those that narrow nothing", () => {
  assert.deepEqual(awards.map((a) => whoOf(a).join(", ")), ["any faculty, any year", "Engineering, 3rd, 4th year", "Arts, domestic", "any faculty, any year", "Indigenous students"]);
});
test("a long text is cut after whole sentences, none of its words lost", () => {
  const long = `${"The award was set up by friends. ".repeat(6)}It honours Dr. Joy Calkin of Acme Inc. Every year one is given. Apply by May 1.`;
  assert.deepEqual(paragraphs("Set up in 1989. In Montreal."), ["Set up in 1989. In Montreal."]);
  assert.deepEqual(paragraphs(long).map((x) => x.slice(0, 12)), ["The award wa", "Apply by May"]);
  assert.equal(paragraphs(long).join(" "), long);
});
test("the page of an award without an address of its own", () => {
  assert.equal(pageOf({ ...awards[0], id: "node/3" }), "https://www.ucalgary.ca/node/3");
  assert.equal(pageOf(awards[0]), "https://www.ucalgary.ca/registrar/awards/any");
});

test("the file: every value the page uses can be picked, and no award comes twice", () => {
  const file = JSON.parse(readFileSync(new URL("../../../data/student_awards.json", import.meta.url), "utf8")) as AwardsFile;
  assert.ok(file.awards.length > 1500);
  assert.equal(new Set(file.awards.map((a) => a.id)).size, file.awards.length);
  for (const f of FILTERS) for (const a of file.awards) for (const v of a[f.id] ?? []) assert.ok((f.options as readonly string[]).includes(v), `${a.id}: ${f.id} ${v}`);
  assert.ok(file.awards.filter((a) => applicationOf(a, file.applications)).length > 500);
  assert.ok(file.awards.some((a) => isPast(a, "2099-01-01")));
});

test("the file: every value has its price or its word, and one can apply for each award with a form from its first day to its last", () => {
  const { awards: all, applications } = JSON.parse(readFileSync(new URL("../../../data/student_awards.json", import.meta.url), "utf8")) as AwardsFile;
  // one row the page leaves open is no reason to stop, days that cannot be read any more are
  assert.ok(applications.filter(windowOf).length > applications.length * 0.8);
  for (const a of all) {
    const { pays, notes } = priceOf(a.value), n = most(a.value), x = applicationOf(a, applications), window = x && windowOf(x);
    if (n === null) assert.ok(pays || notes[0], `${a.id}: ${a.value}`);
    else assert.match(pays!, /^\$\d{1,3}(,\d{3})*(\.\d\d)?$/, `${a.id}: ${a.value}`);
    if (noForm(a)) assert.equal(isOpen(a, applications, "2027-02-01"), false, a.id);
    else if (window && !a.closes) assert.deepEqual([window.from, window.to].map((day) => isOpen(a, applications, `2027-${day}`)), [true, true], a.id);
  }
  const open = all.filter((a) => isOpen(a, applications, "2027-02-01"));
  assert.ok(open.length > 0 && open.length < all.length / 2);
});

test("the Students' Union's own awards are in the list once, found by name and by need, and say when they are over", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}.json`, import.meta.url), "utf8")) as AwardsFile;
  const { awards: all } = read("student_awards"), su = all.filter((a) => a.pages);
  // one the Registrar comes to list is only in its list
  for (const a of read("su_awards_manual").awards) assert.equal(all.filter((b) => b.name.toLowerCase() === a.name.toLowerCase()).length, 1, a.name);
  for (const [q, id] of [["hardship fund", "su-student-hardship-assistance-fund"], ["emergency money", "su-student-hardship-assistance-fund"], ["superwork", "su-superwork"],
    ["conference funding", "su-conference-funding"], ["pride scholarship", "su-pride-scholarship"], ["su club awards", "su-club-awards"], ["eric lahoda scholarship", "su-eric-lahoda-memorial-scholarship"]])
    if (su.some((a) => a.id === id)) assert.ok(asksAwards(q) && findAwards(all, q, {}, "2026-12-30").slice(0, 3).some((a) => a.id === id), q);
  for (const a of su) if (a.closes) assert.deepEqual([isPast(a, a.closes), isPast(a, "2099-01-01")], [false, true], a.name);
  for (const a of su) assert.match(pageOf(a), /^https:\/\/su\.ucalgary\.ca\//);
  assert.doesNotMatch(JSON.stringify(su), /@/, "no email of a staff member");
});
