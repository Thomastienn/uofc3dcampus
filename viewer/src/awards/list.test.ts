import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { about, applicationOf, asksAwards, closing, findAwards, FILTERS, isPast, most, noForm, pageOf, startOf, whoOf, type Award, type AwardsFile, type Picked } from "./list.ts";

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
test("a row says when an award closes, a day of its own by how near it is and a printed one as it is", () => {
  const say = (a: Partial<Award>, close?: string) => closing({ id: "x", name: "x", value: "", ...a }, close ? [{ who: "", name: "Law Awards", close }] : [], TODAY);
  assert.deepEqual(say({ closes: "2026-12-30" }), { say: "closes Wed, Dec 30", state: "soon" });
  assert.deepEqual(say({ closes: "2027-04-05" }), { say: "closes Mon, Apr 5, 2027", state: undefined });
  assert.deepEqual(say({ closes: "2024-04-07" }), { say: "closed Sun, Apr 7, 2024", state: "past" });
  assert.equal(say({ apply: "Law Awards" }, "Sept. 30 for fall disbursement; Jan. 15 for winter disbursement").say, "closes Sept. 30 or Jan. 15");
  assert.equal(say({ apply: "Law Awards" }, "Oct. 30 - Fall Selection Jan. 30 - Winter Selection").say, "closes Oct. 30 or Jan. 30");
  assert.equal(say({ apply: "Law Awards" }, "May 1 Entering JD students must apply for awards by Apr. 1 to be considered").say, "closes May 1, earlier for some");
  assert.equal(say({ apply: "Law Awards" }, "April 30 or until funds are exhausted, whichever earlier").say, "closes April 30 or sooner");
  assert.equal(say({ apply: "Athletic Awards - No application required" }).say, "no application needed");
  assert.equal(say({}).say, undefined);
});
test("whom an award is for, in the words of the filters", () => {
  assert.deepEqual(awards.map((a) => whoOf(a).join(", ")), ["Any faculty, any year", "Engineering, 3rd, 4th year", "Arts, any year, domestic", "Any faculty, any year", "Indigenous students, Any faculty, any year"]);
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
