import assert from "node:assert/strict";
import { test } from "node:test";
import { readConditions } from "./conditions.ts";

test("near what, for how many and open when are read off a query, in any order", () => {
  for (const [typed, want] of [
    ["coffee near ICT", { q: "coffee", near: "ICT" }],
    ["study space close to mac hall", { q: "study space", near: "mac hall" }],
    ["where is the closest washroom to st 140", { q: "where is the washroom", near: "st 140" }],
    ["bike rack beside the library", { q: "bike rack", near: "the library" }],
    ["study room for 4 near ict", { q: "study room", seats: 4, near: "ict" }],
    ["study near ict for four people", { q: "study", seats: 4, near: "ict" }],
    ["lecture hall 200 seats", { q: "lecture hall", seats: 200 }],
    ["6-person room", { q: "", seats: 6 }],
    ["food open late", { q: "food", open: "late" }],
    ["24/7 gym", { q: "gym", open: "03:00" }],
    ["study all night", { q: "study", open: "03:00" }],
    ["food at 2am", { q: "food", open: "02:00" }],
    ["gym at 6 a.m.", { q: "gym", open: "06:00" }],
    ["lunch at noon", { q: "lunch", open: "12:00" }],
    ["food until midnight", { q: "food", open: "23:59" }],
    ["coffee open after 10:30 pm", { q: "coffee", open: "22:30" }],
    ["is the library still open", { q: "is the library", open: "now" }],
    ["whats open now", { q: "", open: "now" }],
    ["what is open near tfdl", { q: "", open: "now", near: "tfdl" }],
  ] as const) assert.deepEqual(readConditions(typed), want, typed);
});

test("words that only look like a condition stay in the query", () => {
  for (const q of ["open area", "open", "open house", "parking for 2 hours", "late registration", "walk me home at night", "art by nature", "cpsc 217", "st 140", "coffee msc", "gym in the oval"]) assert.deepEqual(readConditions(q), { q }, q);
  for (const [typed, q] of [["food near me", "food"], ["coffee nearby", "coffee"], ["nearest coffee near me", "coffee"], ["what is near ict", "ict"], ["a desk for 1 person", "a desk"], ["what time does the gym close", "does the gym close"]]) assert.deepEqual(readConditions(typed), { q }, typed);
});
