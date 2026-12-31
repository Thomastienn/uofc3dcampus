import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { asksDegrees, byFaculty, byField, countItems, degreeSources, findDegrees, guideSay, linesOf, listPrograms, newestEdition, notesOf, planNames, planSay, titleOf, unitsOf, yearsOf, type Item, type Program, type ProgramsFile } from "./degrees.ts";
import { FACULTIES } from "./faculties.ts";

const program = (code: string, name: string, ...plans: string[]): Program =>
  ({ code, kind: /^Minor/.test(name) ? "minor" : /^Master/.test(name) ? "master" : "degree", name, departments: [], effective: "2026-07-01", url: code, guides: [], plans: plans.map((n) => ({ name: n, terms: [{ year: 1, term: null, items: [] }] })) });
const cs = program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science", "BSc Computer Science"), csh = program("CPSCBSCH", "Bachelor of Science (BSc) in Computer Science - Honours", "BSc Honours Computer Science");
const csa = program("CPSCBA", "Bachelor of Arts (BA) in Computer Science"), art = program("ARHIBA", "Bachelor of Arts (BA) in Art History", "x"), minor = program("DATA-MIN", "Minor in Data Science", "x"), com = program("BCOMMBCOMM", "Bachelor of Commerce (BComm)", "x");
const all = [csa, csh, cs, art, minor, com], codes = (q: string) => findDegrees(all, q).hits.map((p) => p.code);
const file = JSON.parse(readFileSync(new URL("../../../../data/programs.json", import.meta.url), "utf8")) as ProgramsFile;

test("a search that asks for degrees finds them by field, those with a plan first", () => {
  assert.deepEqual(codes("degree computer science"), ["CPSCBSC", "CPSCBSCH", "CPSCBA"]);
  assert.deepEqual(codes("comp sci degree"), ["CPSCBSC", "CPSCBSCH", "CPSCBA"]);
  assert.deepEqual(codes("cpsc major"), ["CPSCBSC", "CPSCBSCH", "CPSCBA"]);
  assert.deepEqual(codes("degree plans in art history"), ["ARHIBA"]);
  assert.equal(findDegrees(all, "degree computer science").first, true);
});

test("a credential asks too, and only for its own programs", () => {
  assert.deepEqual(codes("bsc comp sci"), ["CPSCBSC", "CPSCBSCH"]);
  assert.deepEqual(codes("ba computer science"), ["CPSCBA"]);
  assert.deepEqual(codes("honours computer science"), ["CPSCBSCH"]);
  assert.deepEqual(codes("minor data"), ["DATA-MIN"]);
  assert.deepEqual(codes("bcomm"), ["BCOMMBCOMM"]);
});

test("a field's own words come before the same word of a credential", () => {
  assert.deepEqual(codes("degree science").slice(0, 4).sort(), ["CPSCBA", "CPSCBSC", "CPSCBSCH", "DATA-MIN"]);
  assert.deepEqual(codes("degree art"), ["ARHIBA", "CPSCBA"]); // "Bachelor of Arts" last
});

test("asked for no field, it opens the whole list, or the kind asked for", () => {
  assert.deepEqual(findDegrees(all, "programs"), { hits: [], first: false, browse: null });
  assert.deepEqual(findDegrees(all, "degree "), { hits: [], first: true, browse: null });
  for (const [q, kind] of [["minors", "minor"], ["masters programs", "master"], ["phd", "doctor"], ["graduate certificates", "certificate"]] as const) assert.equal(findDegrees(all, q).browse, kind, q);
  assert.deepEqual(codes("bsc"), ["CPSCBSC", "CPSCBSCH"]);
});

test("graduate leaves the undergraduate programs out", () => {
  const hits = findDegrees(file.programs, "graduate computer science degree").hits;
  assert.ok(hits.some((p) => p.kind === "master") && hits.some((p) => p.kind === "doctor"));
  assert.ok(hits.every((p) => p.kind !== "degree" && p.kind !== "minor"));
});

test("the list has every program, and narrows by kind and words", () => {
  assert.equal(listPrograms(file.programs, null, "").length, file.programs.length);
  assert.deepEqual(listPrograms(all, null, "computer").map((p) => p.code), ["CPSCBSC", "CPSCBSCH", "CPSCBA"].sort((x, y) => all.findIndex((p) => p.code === x) - all.findIndex((p) => p.code === y)));
  assert.deepEqual(listPrograms(all, "minor", "").map((p) => p.code), ["DATA-MIN"]);
  assert.ok(listPrograms(file.programs, "doctor", "computer science").length > 0);
});

test("the list has each field once, A to Z, with every way to take it, bachelor's first", () => {
  const rows = (...names: string[]) => byField(names.map((n) => program(n, n))).map((f) => [f.field, ...f.ways.map((w) => w.as)]);
  assert.deepEqual(rows(minor.name, "Master of Science (MSc) Thesis-based in Computer Science", "Minor in Computer Science", csh.name, cs.name), [["Computer Science", "BSc", "BSc Honours", "Minor", "MSc Thesis-based"], ["Data Science", "Minor"]]);
  // names put another way
  assert.deepEqual(rows("Bachelor of Education (BEd) Four-Year - Elementary Science - On-Campus Pathway", "Biostatistics Interdisciplinary Specialization"), [["Biostatistics", "Interdisciplinary Specialization"], ["Elementary Science", "BEd Four-Year On-Campus"]]);
  assert.deepEqual(rows("Master of Laws (LLM), Thesis-based", "Master of Laws (LLM), Course-based", "Master of Finance"), [["Master of Finance", "Master's"], ["Master of Laws", "LLM Course-based", "LLM Thesis-based"]]);
  assert.equal(new Set(byField(file.programs).flatMap((f) => f.ways.map((w) => w.program))).size, file.programs.length);
  const twice = "Bachelor of Arts (BA) Honours in Global Development Studies";
  assert.deepEqual(byField([program("DESTBAH", twice), program("GDSTBAH", twice)])[0].ways.map((w) => w.as), ["BA Honours, DESTBAH", "BA Honours, GDSTBAH"], "two alike are told apart by the calendar's code");
  for (const { field, ways } of byField(file.programs)) assert.equal(new Set(ways.map((w) => w.as)).size, ways.length, field);
});

test("a field's row says that its bachelor's degrees have a plan, or which of them do", () => {
  const say = (...ps: Program[]) => planSay(byField(ps)[0].ways);
  assert.deepEqual([say(cs, csh), say(cs, program("CPSC-MIN", "Minor in Computer Science")), say(minor)], ["Year by year", "Year by year", "Year by year"]);
  assert.deepEqual([say(csa, cs, csh), say(csa)], ["Year by year:\u00a0BSc, BSc\u00a0Honours", ""]);
});

test("a program is in each faculty it names, and one that names its department alone in the faculty that is mostly beside it", () => {
  const made = Object.entries({ a: ["HIST", "AR", "GS"], b: ["SC", "HIST", "AR"], c: ["HIST"], d: ["SC", "GS"], e: ["GS"], f: ["UCALG"], g: [] }).map(([code, departments]) => ({ ...program(code, code), departments }));
  assert.deepEqual([...byFaculty(made, ["NU", "SC", "AR"])].map(([code, ps]) => [code, ...ps.map((p) => p.code)]), [["NU"], ["SC", "b", "d"], ["AR", "a", "b", "c"]]);
  // in the calendar, only those that name neither are in none
  const by = byFaculty(file.programs, FACULTIES.map((f) => f.code)), within = new Set([...by.values()].flat());
  assert.deepEqual(file.programs.filter((p) => !within.has(p) && p.departments.some((d) => d !== "GS" && d !== "UCALG")).map((p) => p.name), []);
  for (const [code, field] of [["SC", "Computer Science"], ["AR", "History"], ["NU", "Nursing"]]) assert.ok(byField(by.get(code)!).some((f) => f.field === field), field);
  assert.ok([...by.values()].every((ps) => ps.length), "a faculty with no program");
});

test("a place search has no degrees, or has them under its places", () => {
  for (const q of ["computer science", "art", "science a", "ba", "med", "bank", "graduate lounge", ""]) assert.deepEqual([asksDegrees(q), findDegrees(all, q)], [false, { hits: [], first: false }], q);
  assert.deepEqual(findDegrees(all, "program office"), { hits: [], first: false });
  assert.equal(findDegrees(all, "program").first, false);
});

test("a program's name is its field and its credential", () => {
  assert.deepEqual(titleOf(csh.name), { field: "Computer Science", credential: "Bachelor of Science (BSc), Honours" });
  assert.deepEqual(titleOf("Bachelor of Health Sciences (BHSc) Honours in Bioinformatics"), { field: "Bioinformatics", credential: "Bachelor of Health Sciences (BHSc) Honours" });
  assert.deepEqual(titleOf(minor.name), { field: "Data Science", credential: "Minor" });
  assert.deepEqual(titleOf("Master of Science (MSc) Thesis-based in Computer Science"), { field: "Computer Science", credential: "Master of Science (MSc) Thesis-based" });
  assert.deepEqual(titleOf("Doctor of Philosophy (PhD), Neuroscience Medicine"), { field: "Neuroscience Medicine", credential: "Doctor of Philosophy (PhD)" });
  assert.deepEqual(titleOf("Master of Music (MMus) Thesis-based, Specialization in Composition"), { field: "Composition", credential: "Master of Music (MMus) Thesis-based" });
  for (const n of [com.name, "Master of Laws (LLM), Course-based", "Bachelor of Design in City Innovation (BDCI) Architecture Concentration"]) assert.deepEqual(titleOf(n), { field: n });
});

test("plans go by what tells them apart", () => {
  const s = "Recommended Course Sequence: Software Engineering";
  assert.deepEqual(planNames(program("", "Bachelor of Science (BSc) in Software Engineering", s, `${s} - Aerospace Minor`, `${s}– Digital Minor`)), ["Software Engineering", "Aerospace Minor", "Digital Minor"]);
  const f = "Bachelor of Film Studies (BFS) Admission";
  assert.deepEqual(planNames(program("", "Bachelor of Film Studies (BFS)", `${f} Pre-Diploma Recommended Degree Guide`, `${f} Post-Diploma Recommended Degree Guide`)), ["Admission Pre-Diploma", "Admission Post-Diploma"]);
  const e = "Bachelor of Education After-Degree";
  assert.deepEqual(planNames(program("", "x", `${e} (On-Campus), Elementary Science`, `${e} (Community-Based), Elementary French`)), ["On-Campus, Elementary Science", "Community-Based, Elementary French"]);
  for (const p of file.programs) { const n = planNames(p); assert.equal(new Set(n).size, p.plans.length, p.name); assert.ok(n.every(Boolean), p.name); }
});

test("units stand apart from the words, unless the words say them, and never more than the list's own as this year's", () => {
  assert.deepEqual(unitsOf(3, "Non-Science Option"), { text: "Non-Science Option", units: "3 units" });
  assert.deepEqual(unitsOf(3, "Open Option", true), { text: "Open Option", units: "Up to 3 units" });
  assert.deepEqual(unitsOf(3, "3 units from Film 331 or 333"), { text: "3 units from Film 331 or 333" });
  assert.deepEqual(unitsOf(3, "9 units of Technical Electives"), { text: "3 of the 9 units of Technical Electives" });
  assert.deepEqual(unitsOf(6, "Core Courses: 12 units from History 320, 341"), { text: "Core Courses: 6 of the 12 units from History 320, 341" });
  assert.deepEqual(unitsOf(3, "Field of History: A minimum of 6 units at the 500 level"), { text: "Field of History: A minimum of 6 units at the 500 level", units: "3 units" });
  assert.deepEqual(unitsOf(3, "d. 3 units Political Science 398 or 399"), { text: "d. 3 units Political Science 398 or 399" });
  assert.deepEqual(unitsOf(undefined, "Practical Experience Requirement"), { text: "Practical Experience Requirement" });
});

test("each kind of choice has its own lines", () => {
  const sets = { s: { name: "List A", courses: ["GEOG 254"] }, t: { name: "List B", courses: [] } }, lines = (any: Item["any"], units?: number) => linesOf({ any, units }, sets);
  assert.deepEqual(lines([{ courses: ["MATH 249"] }, { courses: ["MATH 265"] }]), [{ course: "MATH 249" }, { join: "or", course: "MATH 265" }]);
  assert.deepEqual(lines([{ courses: ["ANTH 201", "ANTH 203"] }], 6), [{ course: "ANTH 201" }, { join: "and", course: "ANTH 203" }]);
  assert.deepEqual(lines([{ set: "s" }, { set: "t" }], 6), [{ text: "List A", units: "6 units", courses: ["GEOG 254"] }, { join: "or", text: "List B", courses: [] }]);
  assert.deepEqual(lines([{ courses: ["MATH 367"] }, { text: "Open Option" }], 3), [{ course: "MATH 367" }, { join: "or", text: "Open Option", units: "3 units", courses: [] }]);
});

test("options that come again are counted, where a count can only mean one thing", () => {
  const open = { any: [{ text: "Open Option" }], units: 3 }, course = { any: [{ courses: ["MATH 249"] }] };
  const times = (items: Item[]) => countItems(items, {}).map((x) => x.times);
  assert.deepEqual(times([open, course, { ...open }, course, { ...open, units: 6 }]), [2, 1, 1, 1]);
  const own = { any: [{ text: "18 units of Biology" }], units: 3 }, either = { any: [{ text: "Group A" }, { text: "Group B" }], units: 3 };
  assert.deepEqual(times([own, own, either, either]), [1, 1, 1, 1]); // "3 of the 18 units, 2" and "2 of A or 2 of B" would say something else
});

test("a note is said once, with all it is on", () => {
  const of = (code: string, note?: string) => ({ any: [{ courses: [code] }], note });
  assert.deepEqual(notesOf([{ year: 1, term: "Fall", items: [of("ENGG 204", "Terminal Course"), of("MATH 211")] }, { year: 1, term: "Winter", items: [of("ENGG 212", "Terminal Course")] }], {}),
    [{ note: "Terminal Course", on: ["ENGG 204", "ENGG 212"] }]);
});

test("every plan has years, and every item something to say", () => {
  for (const p of file.programs) for (const q of p.plans) {
    assert.ok(yearsOf(q).length, q.name);
    for (const t of q.terms) for (const i of t.items) for (const l of linesOf(i, file.sets)) assert.ok("course" in l ? /^[A-Z]{3,4} \S+$/.test(l.course) : l.text.length > 2, `${q.name}: ${JSON.stringify(i)}`);
  }
});

test("a guide of an older year says so", () => {
  assert.deepEqual(guideSay({ edition: "2026-27", url: "" }, "2026-27"), { label: "Program guide 2026-27", sub: "" });
  assert.deepEqual(guideSay({ edition: "2025-26", url: "", part: "BEd", visual: true }, "2026-27"), { label: "Visual guide 2025-26", sub: "BEd. Older: other guides are for 2026-27" });
  assert.match(newestEdition(file), /^20\d\d-\d\d$/);
  const guides = (...editions: string[]) => ({ programs: [{ guides: editions.map((edition) => ({ edition, url: "" })) }, { guides: [] }] }) as unknown as ProgramsFile;
  assert.deepEqual([newestEdition(guides("2025-26", "2026-27", "2024-25")), newestEdition(guides())], ["2026-27", ""]);
});

test("the sources name the calendar's page and the faculty that posts the guides", () => {
  const guide = { edition: "2026-27", url: "https://cumming.example/guide.pdf" }, plan = csh.plans;
  const f = { fetched: "2026-12-19", credits: [{ what: "Programs", source: "Calendar", url: "https://calendar.example/" }, { what: "Guides", source: "Cumming School of Medicine", url: "https://cumming.example/" }], programs: [], sets: {} } as unknown as ProgramsFile;
  const of = (more: Partial<Program>) => degreeSources(f, { ...cs, plans: [], effective: "1901-01-01", ...more });
  assert.deepEqual(of({ guides: [guide] }).map((s) => [s.what, s.kind, s.source]), [["Year-by-year plan", "unknown", "Calendar"], ["Program guides", "fact", "Cumming School of Medicine"]]);
  assert.match(of({ plans: plan, effective: "2026-07-01" })[0].note!, /applies from Jul 1, 2026/);
  assert.deepEqual([of({}).length, of({})[0].note], [1, undefined]);
  // in the file each guide is of a site the credits name
  for (const p of file.programs) assert.equal(degreeSources(file, p).length > 1, p.guides.length > 0, p.code);
});
