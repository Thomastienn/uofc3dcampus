import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { byLetter, clubMeanings, clubRows, current, findClubs, shortName, type ClubsFile } from "./list.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
const file: ClubsFile = read("clubs.json"), clubs = file.clubs;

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
  assert.deepEqual(findClubs(clubs, "student clubs"), { hits: [], asked: true });
  assert.deepEqual(findClubs(clubs, "society"), { hits: [], asked: false });
  assert.deepEqual(findClubs(clubs, "zzzz"), { hits: [], asked: false });
});

test("search lists a few and counts them all, and leaves a club with a room to the places", () => {
  const { hits, all } = clubRows(clubs, "engineering");
  assert.ok(hits.length <= 4);
  assert.equal(all, findClubs(clubs, "engineering").hits.length);
  assert.equal(clubRows([{ name: "Chess Club", seen: "2026-09" }], "chess").all, undefined, "nothing left out");
  assert.deepEqual(clubRows(clubs, "ch").hits, []);
  assert.deepEqual(clubRows(clubs, "gauntlet").hits, []);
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
  const rows = clubs.map((c) => ({ short: shortName(c.name) })), all = byLetter(rows);
  assert.equal(all.flatMap(([, rs]) => rs).length, clubs.length);
  assert.deepEqual(byLetter(["beta", "École", "Alpha", "3D Print", "Edge"].map((short) => ({ short }))).map(([l, rs]) => [l, ...rs.map((r) => r.short)]),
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
