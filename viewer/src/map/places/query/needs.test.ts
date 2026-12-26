import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { needFinder, stem, type Needs } from "./needs.ts";

const f = needFinder({
  coffee: ["latte", "iced coffee"], "IT Support Centre": ["laptop broken", "fix my laptop"], "Lost & Found": ["lost phone", "lost"], "Food Bank": ["free food", "cannot afford food"],
  Clinic: ["cannot sleep", "counsellor", "sick"], "Quiet room": ["sleep"], Eyes: ["eye exam"], Study: ["exam prep", "cram for an exam"], Prayer: ["salah"],
});
const keys = (q: string, exact = false, typos = false) => f(q, exact, typos).map((n) => n.key);

test("the forms of a word share their stem", () => {
  for (const [a, b] of [["swimming", "swim"], ["counsellor", "counselling"], ["batteries", "battery"], ["fries", "fry"], ["printer", "printing"], ["stressed", "stress"], ["depression", "depressed"], ["classes", "class"], ["smoothies", "smoothie"]]) assert.equal(stem(a), stem(b), `${a}, ${b}`);
  for (const [a, b] of [["poster", "post"], ["station", "state"], ["locker", "lock"], ["water", "wat"]]) assert.notEqual(stem(a), stem(b), `${a}, ${b}`);
});

test("exact: the same words in any order and form, but those that say nothing", () => {
  assert.deepEqual([keys("lattes", true), keys("where can i get a latte", true), keys("my laptop is broken", true), keys("food for free", true)], [["coffee"], ["coffee"], ["IT Support Centre"], ["Food Bank"]]);
  assert.deepEqual([keys("sleep", true), keys("i can't sleep", true), keys("cannot sleep", true)], [["Quiet room"], ["Clinic"], ["Clinic"]], "not being able to is another need");
  assert.deepEqual([keys("latte art", true), keys("food", true), keys("", true), keys("where is the", true)], [[], [], [], []]);
});

test("near: a whole phrase in a longer query, or most of one; not one word of two that asks for something else", () => {
  assert.deepEqual([keys("i think i lost my umbrella"), keys("cant afford lunch"), keys("cappuccino"), keys("exam")], [["Lost & Found"], ["Food Bank"], [], []]);
  assert.deepEqual([keys("lost my pho"), keys("counse")], [["Lost & Found"], ["Clinic"]], "the last word is still being typed");
  assert.deepEqual([keys("counsler"), keys("counsler", false, true), keys("salad", false, true)], [[], ["Clinic"], []], "a misspelled word only when asked, and not a short one");
});

test("every phrase of data/needs_manual.json says something and finds its own need", () => {
  const { needs } = JSON.parse(readFileSync(new URL("../../../../../data/needs_manual.json", import.meta.url), "utf8")) as { needs: Needs }, all = needFinder(needs);
  for (const [key, phrases] of Object.entries(needs)) for (const p of phrases) assert.ok(all(p, true).some((n) => n.key === key), `${key}: ${p}`);
  // what the topics pin (ui/search/topics.ts) stays what it says
  for (const q of ["food", "washroom", "study", "coffee", "parking", "gym", "swimming", "shop", "service", "residence", "theatre", "sports", "sculpture", "outdoors", "emergency", "water", "atm", "bench", "automatic door", "ctrain", "bus", "bike rack"]) assert.deepEqual(all(q, true), [], q);
});
