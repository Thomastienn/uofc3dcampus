import assert from "node:assert/strict";
import { test } from "node:test";
import { matchScore, ranked } from "./match.ts";

const top = (q: string, names: string[]) => ranked(names, (n) => matchScore(q, n));

test("matchScore: letters in order, any case or accent, every word of the query", () => {
  assert.ok(matchScore("machall", "MacEwan Hall") > 0);
  assert.ok(matchScore("hall mac", "MacEwan Hall") > 0);
  assert.ok(matchScore("carls", "Carl's Jr.") > 0);
  assert.ok(matchScore("stor", "Stör") > 0);
  assert.equal(matchScore("hall zz", "MacEwan Hall"), 0);
  assert.equal(matchScore("lab", "Hall"), 0);
  assert.equal(matchScore(" ", "MacEwan Hall"), 0);
});

test("ranking: tight and word-start matches beat scattered ones", () => {
  assert.deepEqual(top("lot", ["Life Sciences Innovation Hub", "Lot 10"]), ["Lot 10", "Life Sciences Innovation Hub"]);
  assert.deepEqual(top("es", ["Energy Resources Research Building", "Biological Sciences", "Earth Sciences", "ES"])[0], "ES");
  assert.deepEqual(top("eng", ["Energy Environment Experiential Learning", "Engineering Block A"])[0], "Engineering Block A");
  assert.deepEqual(top("eng", ["Engineering Block A", "ENG"])[0], "ENG", "a tie goes to the shorter");
  assert.deepEqual(top("tfdl", ["Taylor Family High Density Library", "TFDL"])[0], "TFDL");
});

test("ranked: drops misses, ties keep their order, capped", () => {
  assert.deepEqual(ranked(["Lot 2", "Lot 1", "Hall"], (n) => matchScore("lot", n), 1), ["Lot 2"]);
});
