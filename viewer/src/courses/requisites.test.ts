import assert from "node:assert/strict";
import { test } from "node:test";
import type { Course, CourseIndex } from "./courses.ts";
import { clauses, listsNone, mentions, namedBy, need, needsHint, setOut, splitDescription } from "./requisites.ts";

test("a description splits into its text and its labelled requirements", () => {
  const d = "Basics of paradigms.\n\nPrerequisite(s): CPSC 319.\n\nAntirequisite(s): Credit for 449 and 349.\n\nNotes: Waived.\n\nTopics include: logic.";
  assert.deepEqual(splitDescription(d), {
    about: ["Basics of paradigms.", "Topics include: logic."],
    reqs: [{ label: "Prerequisites", text: "CPSC 319." }, { label: "Antirequisites", text: "Credit for 449 and 349." }, { label: "Notes", text: "Waived." }],
  });
  assert.equal(splitDescription("Prererquisite(s): X.").reqs[0].label, "Prerequisites");
  assert.equal(splitDescription("Prerequisite(s) or Corequisite(s): X.").reqs[0].label, "Pre- or corequisites");
});

const ix: CourseIndex = {
  credits: [], fetched: "2026-12-10", terms: [], load: {},
  names: { CPSC: "Computer Science", PHIL: "Philosophy", NURS: "Nursing", NRSG: "Nursing", HTST: "History", ART: "Art" },
  subjects: { CPSC: [["319", ""], ["331", ""], ["449", ""]], PHIL: [["279", ""]], NURS: [["201", ""]], NRSG: [["501", ""]], HTST: [], ART: [] },
};
const show = (bits: ReturnType<typeof mentions>) => bits.map((b) => (typeof b === "string" ? b : `[${b.subject} ${b.number}]`)).join("");

test("course mentions become codes, numbers after a name keep its subject", () => {
  assert.equal(show(mentions("Computer Science 319 or 331", ix)), "[CPSC 319] or [CPSC 331]");
  assert.equal(show(mentions("History 397.01, 402, and 573.", ix)), "[HTST 397.01], [HTST 402], and [HTST 573].");
  assert.equal(show(mentions("CPSC 449 and Philosophy 279", ix)), "[CPSC 449] and [PHIL 279]");
  assert.equal(show(mentions("9 units of Art at the 300-level, including 6 units from Art 332", ix)), "9 units of Art at the 300-level, including 6 units from [ART 332]");
  assert.equal(show(mentions("Nursing 501 or Nursing 201", ix)), "[NRSG 501] or [NURS 201]");
  assert.equal(show(mentions("Nursing (NURS) 501 and either 502 or 506", ix)), "[NURS 501] and either [NURS 502] or [NURS 506]");
});

test("a requirement splits into clauses, and an antirequisite lists only the other courses", () => {
  const rows = clauses("Computer Science 319 or 331; and Philosophy 279.", "CPSC 449", ix);
  assert.deepEqual(rows.map((r) => [r.join, show(r.bits)]), [[undefined, "[CPSC 319] or [CPSC 331]"], ["and", "[PHIL 279]"]]);
  const anti = clauses("Credit for Computer Science 449 and 349 will not be allowed.", "CPSC 449", ix);
  assert.deepEqual(anti.map((r) => show(r.bits)), ["[CPSC 349]"]);
  const more = clauses("Credit for Computer Science 449 and 349 will not be allowed. Majors may not register.", "CPSC 449", ix);
  assert.deepEqual(more.map((r) => show(r.bits)), ["[CPSC 349]", "Majors may not register."]);
});

test("a list of courses stands apart only where the words say how many of them count", () => {
  const say = (text: string) => setOut(mentions(text, ix)).map((p) => (Array.isArray(p) ? show(p) : p.list.map((c) => c.number)));
  assert.deepEqual(say("3 units from Computer Science 319, 331 or Philosophy 279"), ["3 units from ", ["319", "331", "279"]]);
  assert.deepEqual(say("3 units from CPSC 319, 331, 449 or consent of the Department"), ["3 units from ", ["319", "331", "449"], " or consent of the Department"]);
  assert.deepEqual(say("CPSC 319, 331, or 449"), ["One of", ["319", "331", "449"]]);
  assert.deepEqual(say("CPSC 319, 331 and 449"), ["All of", ["319", "331", "449"]]);
  assert.deepEqual(say("CPSC 319, 331, 449"), [["319", "331", "449"]]);
  assert.deepEqual(setOut(mentions("CPSC 319, 331, or 449", ix), "or").map((p) => (Array.isArray(p) ? show(p) : p.list.length)), ["or one of", 3]);
  for (const t of ["CPSC 319 or CPSC 331", "CPSC 319 and CPSC 331 or CPSC 449", "9 units from CPSC 319, 331 and 449", "Admission to a program and CPSC 319, 331 or 449", "Consent of the Department"])
    assert.deepEqual(say(t), [show(mentions(t, ix))], t);
});

test("a course lists those whose prerequisites or corequisites name it", () => {
  const c = (number: string, description: string) => ({ subject: "CPSC", number, title: `T${number}`, description }) as Course;
  const by = namedBy([
    c("331", "Prerequisite(s): Computer Science 319.\n\nAntirequisite(s): Credit for Computer Science 331 and 449 will not be allowed."),
    c("449", "About Computer Science 319.\n\nPrerequisite(s): 3 units from Computer Science 319, 331 or 449.\n\nCorequisite(s): Computer Science 331 and Philosophy 279."),
    c("501", "Prerequisite(s): 3 units in Art, excluding Art 332 and Art 333; and Philosophy 279."),
  ], ix);
  for (const d of ["Prerequisite(s) or Corequisite(s): Art 332.", "Corequisite(s): Prerequisite or Corequisite: Art 332."])
    assert.deepEqual(namedBy([c("502", d)], ix), { "ART 332": [{ subject: "CPSC", number: "502", title: "T502" }] }, d);
  assert.deepEqual(by, {
    "CPSC 319": [{ subject: "CPSC", number: "331", title: "T331" }, { subject: "CPSC", number: "449", title: "T449" }],
    "CPSC 331": [{ subject: "CPSC", number: "449", title: "T449" }],
    "PHIL 279": [{ subject: "CPSC", number: "449", title: "T449", co: true }, { subject: "CPSC", number: "501", title: "T501" }],
  });
});

test("a description lists no prerequisites only when no spelling of one is in it", () => {
  assert.equal(listsNone("Drawing.\n\nAntirequisite(s): Credit for Art 231 and 232 will not be allowed."), true);
  for (const d of ["Prererquisite(s): X.", "Pre-requisite: X.", "Prérequis: French 369.", "Corequisite(s): X."]) assert.equal(listsNone(d), false, d);
});

test("a closed requirement says what it asks for, and never less than all of it", () => {
  const says = (text: string) => needsHint("Prerequisites", text, "CPSC 331", ix);
  assert.equal(says("Computer Science 319."), "CPSC 319");
  assert.equal(says("Computer Science 319 or 449."), "CPSC 319 or 449");
  assert.equal(says("3 units from Computer Science 319, 331, 449 or Philosophy 279."), "CPSC 319 or 3 others");
  assert.equal(says("6 units from Computer Science 319, 331, 449 or Philosophy 279."), "6 units needed");
  assert.equal(says("Computer Science 319 or 449; and Philosophy 279."), "2 needed");
  assert.equal(says("Computer Science 319, 331 and 449; or Philosophy 279 and consent of the Department."), "Any 1 of 2");
  assert.equal(says("Computer Science 319 and consent of the Department of Art."), "CPSC 319 and more");
  assert.equal(says("Consent of the School of Languages, Linguistics, Literatures and Cultures."), "Consent needed");
  assert.equal(says("Admission to a graduate program in Mathematics or consent of the Department."), undefined);
  assert.equal(says("3 units from Computer Science 319, 331, 449 and 3 units from Philosophy 279."), "3 units, with conditions");
  assert.equal(says("60 units including 3 units from Computer Science 319, 331 or 449."), "60 units, with conditions");
  assert.equal(says("54 units and consent of the Department."), "54 units, with conditions");
  assert.equal(says("Computer Science 319 (minimum grade of B) or Philosophy 279 or 377."), undefined);
  assert.equal(says("Computer Science 319 or consent of the Department."), undefined);
  assert.equal(says("Computer Science 319 or 449 or Philosophy 279, or admission to the Master of Arts."), undefined);
  assert.equal(says("3 units from Computer Science 319, 331, 449 or courses labelled Philosophy at the 300 level or above."), undefined);
  assert.equal(says("3 units from Computer Science 319, 331, 449 or Astrology 201."), "3 units needed", "a course we cannot place is not left out of a count");
  assert.equal(says("Admission to the Honours program and Computer Science 319."), "CPSC 319 and more");
  assert.equal(says("Admission to the Schulich School and fourth-year standing in it, or in another."), undefined);
  assert.equal(says("Consent of the Faculty of Arts and Sciences and completion of 30 units."), undefined);
  const math = "Mathematics 30-1, 212 or Mathematics 2 (offered by Continuing Education)", chem = "Chemistry 30 or 212 (or Continuing Education - Chemistry 2)";
  assert.equal(says(`${math}.`), "Grade 12 math or equal");
  assert.equal(says(`${chem} and one of ${math}.`), "Grade 12 courses or equal");
  for (const more of ["admission to the Schulich School of Engineering", "Computer Science 319 or 331"]) assert.equal(says(`${math} and ${more}.`), undefined, more);
  assert.equal(says(`A grade of 80 per cent or higher in ${chem}.`), undefined);
});

test("clauses combine as all, one, or as written", () => {
  assert.equal(need([{}, {}, { join: "and" }]), "all");
  assert.equal(need([{}, { join: "or" }]), "one");
  assert.equal(need([{}, { join: "or" }, { join: "and" }]), undefined);
  assert.equal(need([{}]), undefined);
});
