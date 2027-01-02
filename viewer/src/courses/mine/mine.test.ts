import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../../campus/facts/hours/academic.ts";
import type { Section, SubjectFile, Term } from "../courses.ts";
import { classesIcs, icsEvents } from "./ics.ts";
import { between, choices, dayOf, join, placed, placeSay, readMine, rowsOf, shownTerm, update, walkSay, weekWith, whenSay, without, type Row } from "./mine.ts";
import { asksMine, fileSay, readPaste, readSchedule, subjectsIn, type Place } from "./paste.ts";

const section = (subject: string, number: string, classNbr: string, name: string, component: string, days: string, start: string, end: string): Section => ({
  subject, number, classNbr, section: name, component, session: "Regular", location: "Main UofC Campus", meetings: [{ days, start, end, from: "2027-01-11", to: "2027-04-13" }],
});
const ACCT = [section("ACCT", "217", "10890", "01", "LEC", "MoWe", "12:30", "13:45"), section("ACCT", "217", "10891", "02", "LEC", "TuTh", "14:00", "15:15"), section("ACCT", "217", "10899", "T01", "TUT", "Fr", "09:00", "09:50")];
const CHEM = [section("CHEM", "201", "20001", "01", "LEC", "MoWeFr", "14:00", "14:50"), section("CHEM", "201", "20005", "B05", "LAB", "Mo", "15:00", "17:50")];
const file = (number: string, list: Section[]) => ({ courses: {}, sections: { [number]: { 2271: list } }, leads: {}, past: {} }) as unknown as SubjectFile;
const KNOWN: Record<string, [string][]> = { ACCT: [["217"], ["301"]], CHEM: [["201"]] }, FILES = { ACCT: file("217", ACCT), CHEM: file("201", CHEM) };
const TERMS = [{ id: "2271", name: "Winter 2027", to: "2027-04-13", fetched: "" }] as Term[];
const PLACES = [["SH", "Scurfield Hall"], ["ST", "Science Theatres"], ["EEEL", "EEEL"], ["MTH", "Mathison Hall"]].map(([id, name]) => ({ id, name }));
const read = (text: string) => readPaste(text, KNOWN, FILES, TERMS, PLACES);
const got = (text: string) => read(text).found.map((m) => `${m.subject} ${m.number} ${m.nbr} ${placeSay(m) || "?"}`);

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

test("a copied list gives each class with its own room, and nothing else of it", () => {
  assert.deepEqual(got(LIST), ["ACCT 217 10890 SH 157", "ACCT 217 10899 ?", "CHEM 201 20001 ST 148", "CHEM 201 20005 EEEL 235"]);
  assert.doesNotMatch(JSON.stringify(read(LIST)), /Student|30012345|Ann/);
});

test("without class numbers a class is known by its section, however written", () => {
  assert.deepEqual(got("ACCT 217 - 01\nLecture\n12:30PM - 1:45PM\nSH 157\nCHEM 201 - B05\nLaboratory\n3:00PM - 5:50PM\nEEEL 235"), ["ACCT 217 10890 SH 157", "CHEM 201 20005 EEEL 235"]);
  for (const typed of ["acct217 l02", "ACCT 217 LEC 2", "ACCT 217 02-LEC"]) assert.deepEqual(got(typed), ["ACCT 217 10891 ?"], typed);
  assert.deepEqual(got("ACCT 217 L01 SH\nACCT 217 T01"), ["ACCT 217 10890 SH", "ACCT 217 10899 ?"]);
  assert.deepEqual(got("CHEM 201 L01 ST B05"), ["CHEM 201 20001 ST B05"], "a room is not a lab");
});

test("the portal's Home page, with no dash before the section and full building names", () => {
  assert.deepEqual(got("ACCT  217 02 (3/GRD)\tAnn Lee\tScience Theatres 148\t14:00 - 15:15\tTuTh\nCHEM\u00a0201\u00a0B05 (3/GRD)\tStaff\tEEEL 235"), ["ACCT 217 10891 ST 148", "CHEM 201 20005 EEEL 235"]);
  assert.deepEqual(got("ACCT 217 12:30\nCHEM 201 01-LAB"), [], "a time or a lab's number is no lecture");
});

const event = (day: string, ...lines: string[]) => ["BEGIN:VEVENT", `DTSTART;TZID=America/Edmonton:${day}T123000`, ...lines, "END:VEVENT"], calendar = (...e: string[][]) => ["BEGIN:VCALENDAR", ...e.flat(), "END:VCALENDAR"].join("\r\n");
const IDS = { "1000011": "ACCT 217", "1000021": "CHEM 201" };
const chosen = (text: string, files = FILES, terms = TERMS) => { const r = readSchedule(text, KNOWN, IDS, files, terms, PLACES); return { ...r, found: r.found.map((m) => `${m.term} ${m.nbr} ${placeSay(m) || "?"}`) }; };

test("a calendar file: folded and escaped lines read, a class's days as one, a term that is over left out", () => {
  const r = chosen(calendar(event("20270111", "LOCATION:Scurfield Hall 157\\, Main", "SUMMARY:ACCT 2", " 17 - 01 Lecture"), event("20270113", "SUMMARY:ACCT 217 - 01 Lecture"), event("20260908", "SUMMARY:CHEM 201 - 01"), event("20270115", "SUMMARY:ACCT 301 - 01")));
  assert.deepEqual(r, { found: ["2271 10890 SH 157"], out: ["2271 10891"], missed: ["ACCT 301"] });
  assert.equal(icsEvents("ACCT 217 L01"), null);
});

test("the portal's calendar file: titles only, each class by the course, term and section in its UID", () => {
  const mine = (day: string, uid: string, title: string, place: string) => event(day, `UID:${uid}-1@intrasee.studentSelfService`, "DESCRIPTION:View Walking Directions in Google Maps: https://www.google.com/maps?daddr=0,0", "ORGANIZER;CN=TBD:MAILTO:instructors@intrasee.edu", `LOCATION:${place}`, `SUMMARY:${title}`);
  const text = calendar(mine("20270111", "10000112271101", "Intro Financial Acct", "Scurfield Hall - SH 157"), mine("20270115", "100001122711T01", "Intro Financial Acct", "OFF-SITE - Web-Based Section"),
    mine("20270111", "100002122711B05", "General Chemistry", "Mechanical Engineering - ME 118"), mine("20270112", "10099912271101", "Honours Thesis", "Science A - SA 104"), mine("20260908", "10000212267101", "General Chemistry", "Science Theatres - ST 148"));
  assert.deepEqual(chosen(text), { found: ["2271 10890 SH 157", "2271 10899 ?", "2271 20005 ME 118"], out: ["2271 10891"], missed: ["Honours Thesis"] });
  assert.deepEqual(subjectsIn(text, KNOWN, IDS), ["ACCT", "CHEM"]);
  assert.deepEqual(readSchedule(text, KNOWN, IDS, FILES, TERMS, [...PLACES, { id: "MEB", name: "Mechanical Engineering Building" }]).found.at(-1), { term: "2271", subject: "CHEM", number: "201", nbr: "20005", at: "MEB", room: "118" });
});

test("a file read again: a course it no longer has is said, not removed; so is a class we do not have", () => {
  const before = read(LIST).found, file = (...uids: string[]) => readSchedule(calendar(...uids.map((u) => event("20270111", `UID:${u}@intrasee.studentSelfService`, "SUMMARY:Honours Thesis"))), KNOWN, IDS, FILES, TERMS, PLACES);
  assert.equal(fileSay(file("10000112271102-1"), before), "Saved before but not in this file: CHEM 201. If you dropped it, remove it under All classes.");
  assert.equal(fileSay(file("10000112271101-1", "10000212271101-1", "10099912271101-1"), before), "Not in the public schedule, so not added: Honours Thesis.");
  assert.deepEqual(file("exam-1").missed, ["Honours Thesis"], "a portal event of a form not seen yet");
  assert.equal(fileSay(file("10000112271101-1"), []), "");
});

test("a class in another room on another day, or later in the term, is in each when it meets there", () => {
  const at = (day: string, days: string, place: string) => [...event(day, `UID:10000112271101-${day}@intrasee.studentSelfService`, `LOCATION:${place}`).slice(0, -1), `RRULE:FREQ=WEEKLY;UNTIL=20270413T134500;BYDAY=${days}`, "END:VEVENT"];
  const [m] = readSchedule(calendar(at("20270111", "MO", "Scurfield Hall - SH 157"), at("20270113", "WE", "Science Theatres - ST 148"), event("20270301", "UID:10000112271101-9@intrasee.studentSelfService", "LOCATION:Kinesiology - KN 120")), KNOWN, IDS, FILES, TERMS, PLACES).found;
  assert.deepEqual(["2027-01-11", "2027-01-13", "2027-03-01", "2027-03-03", "2027-03-08"].map((d) => placeSay(placed(m, d, "12:30"))), ["SH 157", "ST 148", "KN 120", "ST 148", "SH 157"]);
  assert.deepEqual(readMine(() => JSON.stringify([m])), [m]);
  assert.equal(dayOf([{ m, s: ACCT[0] }], null, "2027-01-13", 0)!.list[0].m.room, "148");
  const ics = classesIcs([{ m, s: ACCT[0] }], null, (p: Place) => ({ name: placeSay(p) }), "2027-01-01"), events = icsEvents(ics)!.map((e) => [e.on, e.to, e.days, e.place].join(" ")).sort();
  assert.deepEqual(events, ["2027-01-11 2027-02-28 Mo SH 157", "2027-01-13 2027-04-13 We ST 148", "2027-03-01 2027-03-01 Mo KN 120", "2027-03-08 2027-04-13 Mo SH 157"]);
  const again = readSchedule(ics, KNOWN, IDS, FILES, TERMS, PLACES).found[0];
  for (const d of ["2027-01-11", "2027-01-13", "2027-03-01", "2027-03-08"]) assert.equal(placeSay(placed(again, d, "12:30")), placeSay(placed(m, d, "12:30")), `read again on another device: ${d}`);
});

test("a copied page with two rooms for a class: each by its days and time, else none rather than a wrong one", () => {
  const two = (second: string) => read(`ACCT 217\n10890\t01\tLecture\tMo 12:30PM - 1:45PM\tSH 157\tAnn Lee\n${second}\tAnn Lee\nOpen 8 to 4 at ST`).found[0];
  assert.deepEqual(["2027-01-11", "2027-01-13"].map((d) => placeSay(placed(two("We 12:30PM - 1:45PM\tST 148"), d, "12:30"))), ["SH 157", "ST 148"]);
  assert.equal(placeSay(two("12:30PM - 1:45PM\tSH 160")), "SH");
  assert.equal(placeSay(two("12:30PM - 1:45PM\tST 148")), "");
  assert.equal(placeSay(two("")), "SH 157", "another building the page names is no meeting's");
});

test("every class of every term read is found from its portal event", () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8")), courses: { id: string; subject: string; number: string }[] = data("courses.json").courses;
  const ids = Object.fromEntries(courses.map((c) => [c.id, `${c.subject} ${c.number}`])), idOf = new Map(courses.map((c) => [`${c.subject} ${c.number}`, c.id])), DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  assert.equal(Object.keys(ids).length, courses.length);
  for (const f of readdirSync(new URL("../../../../data/sections/", import.meta.url))) {
    const { term, sections }: { term: string; sections: Section[] } = data(`sections/${f}`), files: Record<string, SubjectFile> = {}, listed = sections.filter((s) => idOf.has(`${s.subject} ${s.number}`));
    for (const s of listed) (((files[s.subject] ??= { courses: {}, sections: {}, leads: {}, past: {} }).sections[s.number] ??= {})[term] ??= []).push(s);
    for (const other of ["5W1", "B"]) { // seen in a real file: "1" is the regular session; the other codes are made up
      const text = calendar(...listed.map((s) => {
        const m = s.meetings.find((m) => m.start && m.days && m.from), first = m?.from ?? "2027-01-11", day = new Date(first + "T00:00Z");
        while (m && !m.days!.includes(DAYS[day.getUTCDay()])) day.setUTCDate(day.getUTCDate() + 1);
        return ["BEGIN:VEVENT", `DTSTART;TZID=ABT:${day.toISOString().slice(0, 10).replaceAll("-", "")}T${(m?.start ?? "00:00").replace(":", "")}00`, `UID:${idOf.get(`${s.subject} ${s.number}`)}${term}${s.session === "Regular" ? "1" : other}${s.section}-1@intrasee.studentSelfService`, "SUMMARY:Any", "END:VEVENT"];
      }));
      const r = readSchedule(text, {}, ids, files, [{ id: term, name: "", from: "", to: "", fetched: "" }], []), found = new Set(r.found.map((m) => m.nbr));
      assert.deepEqual({ other, missed: r.missed, lost: listed.filter((s) => !found.has(String(s.classNbr))).map((s) => `${s.subject} ${s.number} ${s.section}`) }, { other, missed: [], lost: [] });
    }
  }
});

test("a calendar file with two open terms: each event goes to the class that runs then, a Fall one from August too", () => {
  const fall = { ...section("ACCT", "217", "70001", "01", "LEC", "TuTh", "08:00", "09:15"), meetings: [{ days: "TuTh", start: "08:00", end: "09:15", from: "2026-08-24", to: "2026-12-09" }] };
  const files = { ...FILES, ACCT: { ...FILES.ACCT, sections: { 217: { 2267: [fall], 2271: ACCT } } } as SubjectFile }, terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-09", fetched: "" }, ...TERMS] as Term[];
  assert.deepEqual(chosen(calendar(event("20270111", "SUMMARY:ACCT 217 01"), event("20260825", "SUMMARY:ACCT 217 01")), files, terms).found, ["2271 10890 ?", "2267 70001 ?"]);
});

test("a calendar file written here gives the same classes on another device", () => {
  const text = classesIcs(rows, null, (p) => ({ name: `${placeSay(p)}, ${PLACES.find((x) => x.id === p.at)!.name}`, url: "https://x.test/" }), "2027-01-01");
  assert.deepEqual(readSchedule(text, KNOWN, IDS, FILES, TERMS, PLACES).found, read(LIST).found);
});

test("a dropped course is left out; one with no class found is said", () => {
  assert.deepEqual(got(LIST.replace("Enrolled", "Dropped")), ["CHEM 201 20001 ST 148", "CHEM 201 20005 EEEL 235"]);
  assert.deepEqual(read("ACCT 217 and ACCT 301 L01, XYZZ 200"), { found: [], out: [], missed: ["ACCT 217", "ACCT 301"] });
});

test("a course number the university does not have is said, and its section is not the course's before it", () => {
  const { found, missed } = read("ACCT 217 L01, ACCT 999 L02");
  assert.deepEqual([found.map((m) => m.nbr), missed], [["10890"], ["ACCT 999"]]);
  assert.deepEqual(read("CHEM 999 L01").missed, ["CHEM 999"]);
});

test("with two terms open: a class number wins in either, then the term the page names, then the sooner", () => {
  const fall = [section("ACCT", "217", "70001", "01", "LEC", "TuTh", "08:00", "09:15")], both = { ACCT: { ...FILES.ACCT, sections: { 217: { 2267: fall, 2271: ACCT } } } as SubjectFile };
  const terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-09", fetched: "" }, ...TERMS] as Term[], nbr = (t: string) => readPaste(t, KNOWN, both, terms, PLACES).found.map((m) => `${m.term} ${m.nbr}`);
  assert.deepEqual(nbr("ACCT 217\n10890 01-LEC SH 157"), ["2271 10890"]);
  assert.deepEqual(nbr("Winter 2027\nACCT 217 - 01 Lecture"), ["2271 10890"]);
  assert.deepEqual(nbr("ACCT 217 L01"), ["2267 70001"]);
});

test("pasted again after a change: a swapped section and a dropped course go, the rest stays", () => {
  const before = read(LIST).found, now = (text: string) => update(before, read(text)).map((m) => m.nbr);
  assert.deepEqual(now(LIST.replace("10890\t01", "10891\t02")), ["10899", "20001", "20005", "10891"]);
  assert.deepEqual(now(LIST.replace("Enrolled", "Dropped")), ["20001", "20005"]);
  assert.deepEqual(now("ACCT 217 L01"), ["10890", "10899", "20001", "20005"]);
});

test("a saved class no longer in the schedule is gone, one of a term that is over or not loaded shows nowhere", () => {
  const list = [...read(LIST).found, { term: "2271", subject: "CHEM", number: "201", nbr: "29999" }], names = (r: ReturnType<typeof rowsOf>) => [r.rows.map((x) => x.m.nbr), r.gone.map((m) => m.nbr)];
  assert.deepEqual(names(rowsOf(list, TERMS, FILES, "2027-01-11")), [["10890", "10899", "20001", "20005"], ["29999"]]);
  assert.deepEqual(names(rowsOf(list, TERMS, { ACCT: FILES.ACCT }, "2027-01-11")), [["10890", "10899"], []]);
  assert.deepEqual(names(rowsOf(list, TERMS, FILES, "2027-04-14")), [[], []]);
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

test("a week as a timetable: from Monday, the weekend only with a class, days off named, classes at once side by side", () => {
  const week = (day: string, list = rows) => weekWith(day, list, DATES).map((d) => `${d.date.slice(5)} ${d.off || d.blocks.map((b) => `${b.x.m.subject} ${b.x.start} ${b.lane + 1}/${b.of}`).join(", ")}`);
  assert.deepEqual(week("2027-01-15"), ["01-11 ACCT 12:30 1/1, CHEM 14:00 1/1, CHEM 15:00 1/1", "01-12 ", "01-13 ACCT 12:30 1/1, CHEM 14:00 1/1", "01-14 ", "01-15 ACCT 09:00 1/1, CHEM 14:00 1/1"]);
  assert.match(week("2027-02-15")[0], /^02-15 .*Family Day/);
  const other = (nbr: string, days: string, start: string, end: string): Row => ({ m: { ...rows[0].m, nbr }, s: section("ACCT", "217", nbr, "09", "LEC", days, start, end) });
  assert.deepEqual(week("2027-01-16", [other("1", "Sa", "09:00", "12:00"), other("2", "Sa", "10:00", "11:00"), other("3", "Sa", "11:00", "12:30"), other("4", "Sa", "12:30", "13:00")]).at(-1),
    "01-16 ACCT 09:00 1/2, ACCT 10:00 2/2, ACCT 11:00 2/2, ACCT 12:30 1/1", "a free place is taken again, and a class after them has the whole width");
});

test("My classes shows one term, the next class's or the one picked, and counts its rows alone", () => {
  const ahead: Section = { ...ACCT[1], classNbr: "50001", meetings: [{ days: "TuTh", start: "10:00", end: "11:50", from: "2027-05-04", to: "2027-06-17" }] };
  const files = { ACCT: { ...FILES.ACCT, sections: { 217: { 2267: [ACCT[0]], 2271: ACCT, 2273: [ahead] } } } as unknown as SubjectFile };
  const terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-18" }, ...TERMS, { id: "2273", name: "Spring 2027", to: "2027-06-22" }, { id: "2277", name: "Fall 2027", to: "2027-12-20" }] as Term[];
  const saved = [["2273", "50001"], ["2271", "10890"], ["2271", "10899"], ["2271", "99999"], ["2267", "10890"]].map(([term, nbr]) => ({ term, subject: "ACCT", number: "217", nbr }));
  const show = (picked: string, today = "2027-01-12", list = saved) => {
    const s = shownTerm(rowsOf(list, terms, files, today), terms, DATES, today, 0, picked), x = s.day?.list[s.day.next];
    return [s.terms.map((t) => t.id).join(), s.term?.id, s.rows.length + s.gone.length, x && `${s.day!.date} ${x.m.nbr}`];
  };
  assert.deepEqual(show(""), ["2271,2273", "2271", 3, "2027-01-13 10890"], "the next class's term, whichever was saved first; neither the class of a term that is over nor the other term's counts");
  assert.deepEqual(show("2273"), ["2271,2273", "2273", 1, "2027-05-04 50001"], "a term ahead opens on its first class");
  assert.deepEqual(show("2273 2027-05-06 10:00 50001").slice(1, 3), ["2273", 1], "a class tapped in the week keeps its term");
  assert.deepEqual(show("2271", "2027-05-01"), ["2273", "2273", 1, "2027-05-04 50001"], "a picked term that is over gives way");
  assert.deepEqual([show("", "2027-01-12", saved.slice(4)), show("", "2027-01-12", saved.slice(3, 4))], [["", undefined, 0, undefined], ["2271", "2271", 1, undefined]]);
});

test("the time to walk is between two known buildings that differ", () => {
  const { list } = dayOf(rows, DATES, "2027-01-11", 0)!;
  assert.deepEqual([between(list[0], list[1]), between(list[1], list[2]), between(list[2], undefined)], [15, 10, null]);
  assert.equal(between({ ...list[0], end: "13:00" }, list[1]), null, "an hour is no rush");
  assert.equal(between({ ...list[0], m: { ...list[0].m, at: undefined } }, list[1]), null);
  assert.equal(between({ ...list[0], m: { ...list[0].m, at: "ST" } }, list[1]), null);
  assert.deepEqual([walkSay("ST", 8, 10), walkSay("ST", 10, 10).late, walkSay("ST", 12, 10), walkSay("ST", 6, 0)], [{ late: false, say: "About 8 min walk from ST" }, false,
    { late: true, say: "Tight: about 12 min to walk from ST, 10 min between classes" }, { late: true, say: "No time to walk from ST, about 6 min away" }]);
});

test("when a class is, from now", () => {
  const x = dayOf(rows, DATES, "2027-01-11", 0)!.list[0], say = (h: number, m: number) => whenSay(x, "2027-01-11", "2027-01-11", h * 60 + m);
  assert.deepEqual([say(12, 30), say(12, 5), say(11, 30), whenSay(x, "2027-01-11", "2027-01-10", 0)], ["On now, until 13:45", "In 25 min, at 12:30", "Today at 12:30", "Mon, Jan 11 at 12:30"]);
});

test("saved classes: pasted again they keep a building set by hand, and a broken save is none", () => {
  const a = { term: "2271", subject: "ACCT", number: "217", nbr: "10890", at: "SH" }, b = { ...a, nbr: "10899", at: undefined };
  assert.deepEqual(join([a], [{ term: "2271", subject: "ACCT", number: "217", nbr: "10890" }, b]), [a, b]);
  assert.deepEqual(join([a], [{ ...a, at: "MTH" }]), [{ ...a, at: "MTH" }]);
  assert.deepEqual(without([a, b], a), [b]);
  assert.deepEqual(readMine(() => JSON.stringify([a, { term: 1 }, null])), [a]);
  assert.deepEqual([readMine(() => "{"), readMine(() => null), readMine(() => "{}")], [[], [], []]);
});

test("the buildings to pick from start with our guess, each once", () => {
  const list = (best?: Parameters<typeof choices>[1]) => choices(PLACES, best).map((c) => `${c.value}${"description" in c ? ` (${c.description})` : ""}`);
  assert.deepEqual(list({ in: ["EEEL"], pct: 90 }), ["EEEL (Our guess, 90% likely)", "SH", "ST", "MTH"]);
  assert.deepEqual(list({ in: ["ST", "MTH"], pct: 0 }), ["ST (Our guess, ST or MTH, under 10% likely)", "MTH (Our guess, ST or MTH, under 10% likely)", "SH", "EEEL"]);
  assert.deepEqual(list(), ["SH", "ST", "EEEL", "MTH"]);
});

test("the calendar file: weekly to the last day, days off left out, a reminder, the building only where known", () => {
  const ics = classesIcs(rows, DATES, (p) => ({ name: `${placeSay(p)} building`, url: `https://x.test/?place=${p.at}` }), "2026-12-30").replaceAll("\r\n ", "");
  const twice = { ...rows[0], s: { ...rows[0].s, meetings: [...rows[0].s.meetings, ...rows[0].s.meetings] } };
  assert.equal(classesIcs([twice], DATES, () => ({ name: "", url: "" }), "2026-12-30").split("BEGIN:VEVENT").length, 2, "a meeting listed twice is one event");
  const [acct, tut] = ics.split("BEGIN:VEVENT").slice(1);
  for (const line of ["DTSTART:20270111T123000", "DTEND:20270111T134500", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270413T235900", "EXDATE:20270215T123000,20270217T123000", "SUMMARY:ACCT 217 lecture", "LOCATION:SH 157 building", "TRIGGER:-PT15M"])
    assert.ok(acct.includes(line + "\r\n"), line);
  assert.ok(tut.includes("DTSTART:20270115T090000") && !tut.includes("LOCATION"));
});

test("a search for one's own classes is known from one for any class", () => {
  for (const q of ["my classes", "my class schedule", "import schedule", "My timetable"]) assert.ok(asksMine(q), q);
  for (const q of ["classes", "class schedule", "chemistry courses", "academy class"]) assert.ok(!asksMine(q), q);
});
