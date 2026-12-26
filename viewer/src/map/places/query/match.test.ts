import assert from "node:assert/strict";
import { test } from "node:test";
import { matchScore, termScore, words } from "./match.ts";

const top = (q: string, names: string[]) => names.filter((n) => matchScore(q, n) > 0).sort((a, b) => matchScore(q, b) - matchScore(q, a));

test("matchScore: every query word starts a word, any case or accent", () => {
  assert.ok(matchScore("crai", "Craigie Hall") > 0);
  assert.ok(matchScore("machall", "MacEwan Hall") > 0, "over the starts of several words");
  assert.ok(matchScore("tfdl", "Taylor Family Digital Library") > 0, "initials");
  assert.ok(matchScore("hall mac", "MacEwan Hall") > 0);
  assert.ok(matchScore("st148", "ST 148") > 0);
  assert.ok(matchScore("104a", "SA 104A") > 0);
  assert.ok(matchScore("carls", "Carl's Jr.") > 0);
  assert.ok(matchScore("stor", "Stör") > 0);
  assert.ok(matchScore("ewan", "MacEwan Hall") > 0, "a camelCase step starts a word");
  assert.equal(matchScore("hall zz", "MacEwan Hall"), 0);
  assert.equal(matchScore("lab", "Hall"), 0);
  assert.equal(matchScore(" ", "MacEwan Hall"), 0);
  assert.equal(matchScore("lo", "Taylor Family Digital Library"), 0, "a match starts at a word");
  assert.equal(matchScore("lot", "Life Sciences Innovation Hub"), 0, "no letters scattered inside words");
  assert.equal(matchScore("eng", "Energy Environment Experiential Learning"), 0);
});

test("ranking: a whole word, then the start of one, then starts of several; the first word counts more", () => {
  assert.deepEqual(top("es", ["Biological Sciences", "Earth Sciences", "Esso", "ES"]), ["ES", "Esso", "Earth Sciences"]);
  assert.deepEqual(top("eng", ["Engineering Block A", "ENG"]), ["ENG", "Engineering Block A"]);
  assert.deepEqual(top("tfdl", ["Taylor Family High Density Library", "TFDL"]), ["TFDL", "Taylor Family High Density Library"]);
  assert.deepEqual(top("hall", ["MacEwan Hall", "Hall of Fame"]), ["Hall of Fame", "MacEwan Hall"]);
  assert.equal(matchScore("sci", "Science A"), matchScore("sci", "Science Theatres"), "equal matches tie, for distance to order");
});

test("typos: one wrong, missing, extra or swapped letter, only when asked, not in numbers or short words", () => {
  const t = (q: string, text: string) => termScore(q, words(text), 1) > 0;
  assert.equal(termScore("cragie", words("Craigie Hall")), 0);
  assert.ok(t("cragie", "Craigie Hall") && t("criagie", "Craigie Hall") && t("craogie", "Craigie Hall") && t("craiggie", "Craigie Hall"));
  assert.ok(t("macewna", "MacEwan Hall"), "over a camelCase step");
  assert.ok(t("mckewan", "MacEwan Hall") && t("mccaigg", "McCaig Tower"), "Mc for Mac is not counted as one");
  assert.ok(!t("149", "ST 148") && !t("1490", "ST 1480") && !t("lat", "Lot 10") && !t("xraigie", "Craigie Hall") && !t("crxxgie", "Craigie Hall"));
  assert.ok(termScore("crai", words("Craigie Hall"), 1) > termScore("cragie", words("Craigie Hall"), 1));
});

test("letters run over words only as a name's initials or its words, not as bits of two", () => {
  for (const [q, text] of [["math", "Material Handling Facility"], ["nap", "North of 24 Avenue NW and Entrance to Parking"], ["scan", "South of Crowchild Trail NW and Charleswood Drive NW"], ["bsa", "Bench near SA"]]) assert.equal(matchScore(q, text), 0, q);
  for (const [q, text] of [["mach", "MacEwan Hall"], ["scib", "Science B"], ["socsci", "Social Sciences"], ["socsc", "Social Sciences"], ["biosc", "Biological Sciences"], ["tfdlib", "Taylor Family Digital Library"], ["ccit", "Calgary Centre for Innovative Technology"]]) assert.ok(matchScore(q, text) > 0, q);
  assert.deepEqual([words("A&W"), words("a and w"), words("Bound & Copied")], [["aw"], ["aw"], ["bound", "copied"]]);
});

test("a typo in a category word or a unit is off one whole word, not the start of a longer one or of two", () => {
  for (const [q, text] of [["charger", "Members' showers, change rooms, lockers"], ["soup", "supper"]]) assert.equal(termScore(q, words(text), 1, 0, false), 0, q);
  assert.ok(termScore("washrom", words("washroom"), 1, 0, false) > 0);
  assert.ok(termScore("counsling", words("counselling"), 2, 0, false) > 0, "two letters missing");
});

test("a long word may be two typos off, or end another way", () => {
  assert.equal(termScore("kinseology", words("Kinesiology"), 1), 0);
  assert.ok(termScore("kinseology", words("Kinesiology"), 2) > 0);
  assert.ok(termScore("advisor", words("Advising Office"), 1) > 0 && termScore("018", ["18"], 1) > 0 && !termScore("018", ["180"], 1));
});
