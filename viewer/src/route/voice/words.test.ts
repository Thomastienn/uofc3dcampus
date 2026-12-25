import assert from "node:assert/strict";
import { test } from "node:test";
import { spoken } from "./words.ts";

const names = new Map([["TFDL", "Taylor Family Digital Library"], ["MS", "Mathematical Sciences"], ["ES", "Earth Sciences"], ["AD", "Administration"], ["EEEL", "Energy Environment Experiential Learning"]]);

test("a step as a voice reads it", () => {
  for (const [kind, text, want] of [
    ["stair", "Take the stairs down 1 floor to floor 01", "Take the stairs down to floor 1"],
    ["elevator", "Take the elevator up 12 floors to floor 14", "Take the elevator up to floor 14"],
    ["elevator", "Take the elevator down 2 floors to floor B1", "Take the elevator down to floor B 1"],
    ["leave", "Leave TFDL by the main entrance on the east side", "Leave Taylor Family Digital Library by the main entrance on the east side"],
    ["walk", "Walk about 100 m outside", "Walk about 100 metres outside"],
    ["through", "Go through ES to MS, where this is floor 02", "Go through Earth Sciences to Mathematical Sciences, where this is floor 2"],
    ["arrive", "Arrive at MS 211", "You have arrived at M S 211"],
    ["arrive", "Arrive at EEEL 317B", "You have arrived at E E E L 317 B"],
    ["arrive", "Arrive at MS EL01A", "You have arrived at M S E L 01 A"],
    ["arrive", "Arrive at AD", "You have arrived at Administration"],
    ["arrive", "Arrive at University station", "You have arrived at University station"],
    ["arrive", "Arrive at ATM", "You have arrived at ATM"],
    ["arrive", "Arrive back at the start", "You are back at the start"],
  ] as const) assert.equal(spoken({ kind, text }, names), want);
});
