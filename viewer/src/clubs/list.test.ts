import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { atWeek, byLetter, clubMeanings, clubRows, current, findClubs, isOld, kindsOf, shortName, type Club, type ClubsFile } from "./list.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
const file: ClubsFile = read("clubs.json"), clubs = file.clubs;
/** A few as the list had them on 2026-12-30: the file is read again each day, and a club that folds is no fault of search. */
const some: Club[] = [
  { name: "Habitat For Humanity UCalgary Chapter", about: "Our mission is to mobilize student volunteers to help the community at the University of Calgary." },
  { name: "Jade Tile Mahjong 玉牌麻将社", short: "JTM", about: "A welcoming student community that is dedicated to the game of mahjong." },
  { name: "Robotics Operation & Autonomous Mapping", short: "ROAM", about: "A student-led team building autonomous systems, combining robotics and geomatics." },
  { name: "Swing Dance Club, UofC", about: "Spreading our love of swing dancing around campus." },
  { name: "UC Dance Company", short: "UCDC", about: "A team composed of high level dancers within the University of Calgary." },
  { name: "UCalgary Bhangra Club", short: "UCBC", about: "Relieve some stress by learning an exciting dance routine." },
].map((c) => ({ ...c, seen: "2026-12" }));

test("a club not seen for a year is gone, even when the list is no longer read", () => {
  const f = { ...file, clubs: [{ name: "Old", seen: "2025-09" }, { name: "New", seen: "2025-10" }] };
  assert.deepEqual(current(f, "2026-09-30").map((c) => c.name), ["Old", "New"].slice(1));
  assert.deepEqual(current(f, "2026-08-30").length, 2);
  assert.deepEqual(current(file, `${+clubs.map((c) => c.seen).sort().at(-1)!.slice(0, 4) + 2}-01-01`), []);
});

test("a club is found by a word of its name, and the general words find none", () => {
  const some = ["University of Calgary Chess Club", "Chess and Go Society", "Muslim Students' Association", "Chinese Students' Association"].map((name) => ({ name, seen: "2026-09" }));
  const named = (q: string) => findClubs(some, q).hits.map((c) => c.name).sort();
  assert.deepEqual([named("chess"), named("muslim students association")], [["Chess and Go Society", "University of Calgary Chess Club"], ["Muslim Students' Association"]]);
  for (const c of clubs) assert.ok(findClubs(clubs, c.name).hits.includes(c), c.name);
  assert.deepEqual(findClubs(clubs, "student clubs"), { hits: [], named: 0, asked: true });
  for (const q of ["society", "zzzz"]) assert.deepEqual(findClubs(clubs, q), { hits: [], named: 0, asked: false });
});

test("a club is found by what it says it does, in any form of the word, under those that q names", () => {
  const found = (q: string) => { const { hits, named } = findClubs(some, q); return { names: hits.map((c) => c.name), named }; };
  const want = { mahjong: "Jade Tile Mahjong 玉牌麻将社", robotics: "Robotics Operation & Autonomous Mapping", volunteering: "Habitat For Humanity UCalgary Chapter", volunteers: "Habitat For Humanity UCalgary Chapter", dance: "UCalgary Bhangra Club", "club for poor children": undefined };
  for (const [q, name] of Object.entries(want)) if (name) assert.ok(found(q).names.includes(name), q); else assert.deepEqual(found(q).names, [], q);
  const dance = found("dance");
  assert.deepEqual([dance.named, dance.names.slice(0, 2).sort(), dance.names.length], [2, ["Swing Dance Club, UofC", "UC Dance Company"], 3]);
  assert.deepEqual(found("university").names, [], "a word most say is no answer");
  assert.equal(clubRows([{ name: "Kind Hands", seen: "2026-12", about: "We volunteer.", place: "A room" }], "volunteering").typed, false);
});

test("a search for a kind of club has the clubs first, but not over a place with that name", () => {
  const top = (q: string, of = some) => clubRows(of, q).top;
  assert.deepEqual(["dance club", "Dance clubs ", "dance", "clubs", "club dance", "curling club"].map((q) => top(q)), [true, true, false, false, false, false]);
  assert.equal(top("dance club", [...some, { name: "Dance Lounge", seen: "2026-12", place: "Dance Lounge" }]), false);
});

test("a club is found by its short name", () => assert.equal(findClubs(some, "ROAM").hits[0].name, "Robotics Operation & Autonomous Mapping"));

test("the categories are the clubs' own, A to Z, and each club is under all of its", () => {
  const kinds = kindsOf(clubs);
  assert.deepEqual(kinds.map(([k]) => k), [...kinds.map(([k]) => k)].sort());
  assert.ok(kinds.length > 5 && kinds.every(([, n]) => n > 0));
  assert.deepEqual(kindsOf([{ kinds: ["Sports", "Academic"] }, { kinds: ["Academic"] }, {}]), [["Academic", 2], ["Sports", 1]]);
});

test("a table is told while its day is today or ahead, and never after", () => {
  // Clubs Week of September 2026, and a sheet that names no courtyard
  const tables = [{ day: "2026-09-14", table: 3, courtyard: "North" }, { day: "2026-09-17", table: 90 }];
  assert.deepEqual(atWeek(tables, "2026-09-12"), ["At Clubs Week on Mon, Sep 14, table 3, North Courtyard", "At Clubs Week on Thu, Sep 17, table 90"]);
  assert.deepEqual(atWeek(tables, "2026-09-17"), ["At Clubs Week today, table 90"]);
  assert.deepEqual([atWeek(tables, "2026-09-18"), atWeek(undefined, "2026-09-12")], [[], []]);
});

test("a file from before the clubs said what they do still lists and finds them", () => {
  const old: Club[] = [{ name: "University of Calgary Chess Club", seen: "2026-09" }, { name: "CJSW", seen: "2026-09", place: "CJSW Radio" }];
  assert.deepEqual([current({ read: "2026-12-26", week: "2026-09", page: "https://su.ucalgary.ca/", clubs: old }, "2026-12-30"), kindsOf(old), atWeek(old[0].tables, "2026-09-01")], [old, [], []]);
  assert.deepEqual([isOld({ ...file, clubs: old }), isOld(file)], [true, false]);
  assert.deepEqual([findClubs(old, "chess").hits, clubRows(old, "chess").typed, findClubs(old, "volunteering").hits], [[old[0]], true, []]);
});

test("search lists a few and counts them all, and leaves a club with a room to the places", () => {
  const six = ["A", "B", "C", "D", "E", "F"].map((x) => ({ name: `Chess ${x}`, seen: "2026-09" })), few = clubRows(six, "chess");
  assert.deepEqual([few.hits.length, few.all, clubRows(six.slice(2), "chess").all], [4, 6, undefined]);
  assert.deepEqual(clubRows(clubs, "ch").hits, []);
  assert.deepEqual(clubRows([...some, { name: "The Gauntlet", seen: "2026-12", place: "The Gauntlet" }], "gauntlet").hits, []);
});

test("every room a club is given is a club's place", () => {
  const places = new Set(read("places.json").places.filter((p: { kind: string }) => p.kind === "club").map((p: { name: string }) => p.name));
  const given = clubs.flatMap((c) => c.place ?? []);
  assert.ok(given.length > 5);
  for (const p of given) assert.ok(places.has(p), p);
});

test("a row says what tells the club from the others", () => {
  const short = { "University of Calgary Chess Club": "Chess Club", "UCalgary Sleep Club": "Sleep Club", "U of C Badminton Club": "Badminton Club", "UofC panhellenic Association": "Panhellenic Association",
    "Computer Science Undergraduate Society (CSUS)": "Computer Science Undergraduate Society", "Kula Ring (anthropology club)": "Kula Ring (anthropology club)", UCMAP: "UCMAP" };
  for (const [name, want] of Object.entries(short)) assert.equal(shortName(name), want);
  assert.ok(clubs.every((c) => shortName(c.name).length > 1));
});

test("the alphabet's list has every club once, a letter's rows in order", () => {
  const rows = clubs.map((c) => ({ label: shortName(c.name) })), all = byLetter(rows);
  assert.equal(all.flatMap(([, rs]) => rs).length, clubs.length);
  assert.deepEqual(byLetter(["beta", "École", "Alpha", "3D Print", "Edge"].map((label) => ({ label }))).map(([l, rs]) => [l, ...rs.map((r) => r.label)]),
    [["#", "3D Print"], ["A", "Alpha"], ["B", "beta"], ["E", "École", "Edge"]]);
});

test("when no club has the words, those whose name means about the same, by what tells them apart", () => {
  const on: Record<string, number[]> = { chess: [1, 0], boardgames: [0.9, 0.4], tabletop: [1, 0.1], dance: [0, 1], ballet: [0.5, 0.8], student: [1, 1] };
  const vectors = { find: (w: string) => (w in on ? Object.keys(on).indexOf(w) : undefined),
    of: (ws: string[]) => { const v = [0, 1].map((i) => ws.reduce((s, w) => s + (on[w]?.[i] ?? 0), 0)), size = Math.hypot(...v); return size ? new Float32Array(v.map((x) => x / size)) : null; } };
  const clubs = ["University of Calgary Chess Club", "Tabletop Society", "Student Dance Association"].map((name) => ({ name, seen: "2026-09" })), meanings = clubMeanings(clubs, vectors);
  const by = (q: string) => clubRows(clubs, q, meanings), found = by("boardgames");
  assert.deepEqual([found.hits.map((c) => c.name), found.meant!.asked], [["Tabletop Society", "University of Calgary Chess Club"], false]);
  assert.equal(by("ballet team").meant!.asked, true);
  assert.deepEqual([by("chess").meant, by("clubs").meant, clubRows(clubs, "boardgames").hits], [undefined, undefined, []], "not beside a name with the words, nor for clubs at large");
});
