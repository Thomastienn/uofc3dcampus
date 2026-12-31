import assert from "node:assert/strict";
import { test } from "node:test";
import { readAnswers, tickText, unmet, type Question } from "./questions.ts";

const ucid: Question = { name: "q1", label: "UCID", kind: "text", options: [], required: true };
const agree: Question = { name: "q2[]", label: "Terms", kind: "checkbox", options: ["I agree"], required: true };
const note: Question = { name: "q3", label: "Note", kind: "textarea", options: [], required: false };

test("unmet: a needed answer missing or blank, one not offered, one too long", () => {
  assert.equal(unmet(ucid), true);
  assert.equal(unmet(ucid, ["  "]), true);
  assert.equal(unmet(ucid, ["30000000"]), false);
  assert.equal(unmet(ucid, ["x".repeat(501)]), true);
  assert.equal(unmet(agree, []), true);
  assert.equal(unmet(agree, ["Yes"]), true);
  assert.equal(unmet(agree, ["I agree"]), false);
  assert.equal(unmet(note), false);
});

test("readAnswers: an entry per question, unasked fields dropped, null when one is unmet or malformed", () => {
  assert.deepEqual(readAnswers([ucid, agree, note], { q1: [" 30000000 "], "q2[]": ["I agree"], session: ["9"] }), { q1: ["30000000"], "q2[]": ["I agree"], q3: [] });
  assert.equal(readAnswers([ucid], undefined), null);
  assert.equal(readAnswers([ucid], { q1: "30000000" }), null);
  assert.equal(readAnswers([note], { q3: [1] }), null);
  assert.deepEqual(readAnswers([], { q1: ["x"] }), {});
});

test("tickText: the box needs no word of itself, and the page a tick names leaves its words, without the stop after it", () => {
  assert.deepEqual(tickText("By checking this box, I agree to inspect it."), { text: "I agree to inspect it." });
  assert.deepEqual(tickText("Done the orientation at https://a.example/f/x_y."), { text: "Done the orientation at the page below.", page: "https://a.example/f/x_y" });
  assert.deepEqual(tickText("I agree"), { text: "I agree" });
});
