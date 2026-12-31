import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listed } from "./events.ts";
import { buttonText, whatsOn, withPerk } from "./week.ts";

const NOW = Date.UTC(2027, 0, 13, 19), H = 3600e3; // noon in Calgary
const at = (title: string, hours: number) => ({ title, host: "Club", place: "", tags: [], start: NOW + hours * H, end: NOW + (hours + 1) * H, later: [], where: { kind: "none" } }) as unknown as Listed;
const titles = (es: Listed[]) => es.map((e) => e.title);

test("today first, then the week, a repeating event once and later ones after them", () => {
  const w = whatsOn([at("Chess", 2), at("Film", 30), at("Chess", 50), at("Gala", 24 * 9)], NOW);
  assert.deepEqual([titles(w.today), titles(w.week), titles(w.later)], [["Chess"], ["Film"], ["Gala"]]);
  assert.equal(buttonText(w), "1 event today");
});

test("with nothing today the button counts the week, and an empty week has only later ones, without a count", () => {
  assert.equal(buttonText(whatsOn([at("Film", 30), at("Quiz", 40)], NOW)), "2 events this week");
  const w = whatsOn([at("Gala", 24 * 9)], NOW);
  assert.deepEqual([titles(w.later), buttonText(w)], [["Gala"], "Events"]);
});

test("only those with free food, a repeating one at its next date that has it, its other dates kept", () => {
  const fed = (title: string, hours: number) => ({ ...at(title, hours), perks: ["food" as const] });
  const w = withPerk(whatsOn([fed("Quiz", 1), at("Chess", 2), at("Film", 30), fed("Chess", 50), at("Chess", 24 * 9), fed("Gala", 24 * 9)], NOW), "food", NOW);
  assert.deepEqual([titles(w.today), titles(w.week), titles(w.later)], [["Quiz"], ["Chess"], ["Gala"]]);
  assert.deepEqual([w.week[0].start, w.week[0].later.map((x) => x.start)], [NOW + 50 * H, [NOW + 2 * H, NOW + 24 * 9 * H]]);
});

test("one that runs for months is listed apart, and the button does not count it", () => {
  const w = whatsOn([{ ...at("Season", -500), end: NOW + 900 * H }, at("Chess", 2)], NOW);
  assert.deepEqual([titles(w.running), titles(w.today), buttonText(w)], [["Season"], ["Chess"], "1 event today"]);
});
