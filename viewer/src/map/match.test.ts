import assert from "node:assert/strict";
import { test } from "node:test";
import { EXACT, INSIDE, LETTERS, matchScore, ranked, START, WORD } from "./match.ts";

test("matchScore: whole, start, word start, inside, letters in order", () => {
  assert.equal(matchScore("es", "ES"), EXACT);
  assert.equal(matchScore("earth", "Earth Sciences"), START);
  assert.equal(matchScore("sciences", "Earth Sciences"), WORD);
  assert.equal(matchScore("es", "Biological Sciences"), INSIDE);
  assert.equal(matchScore("machall", "MacEwan Hall"), LETTERS);
  assert.equal(matchScore("Mac Hall", "MacEwan Hall"), LETTERS);
  assert.equal(matchScore("carls", "Carl's Jr."), START);
  assert.equal(matchScore("stor", "Stör"), EXACT);
  assert.equal(matchScore("ewh", "MacEwan Hall"), 0, "letters must start at a word");
  assert.equal(matchScore("mh", "MacEwan Hall"), 0, "letters need 3+");
  assert.equal(matchScore(" ", "MacEwan Hall"), 0);
});

test("ranked: best first, ties in order, capped", () => {
  const names = ["Biological Sciences", "Social Sciences", "Earth Sciences", "ES", "Administration"];
  assert.deepEqual(ranked(names, (n) => matchScore("es", n), 3), ["ES", "Biological Sciences", "Social Sciences"]);
});
