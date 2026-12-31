import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { words } from "./match.ts";
import { readVectors, type Vectors } from "./meaning.ts";
import { needFinder, stem, SURE, type Needs, type Phrases } from "./needs.ts";

const NEEDS: Needs = {
  coffee: ["latte", "iced coffee"], "IT Support Centre": ["laptop broken", "fix my laptop"], "Lost & Found": ["lost phone", "lost"], "Food Bank": ["free food", "cannot afford food"],
  Clinic: ["cannot sleep", "counsellor", "sick"], "Quiet room": ["sleep"], Eyes: ["eye exam"], Study: ["exam prep", "cram for an exam"], Prayer: ["salah"],
};
const f = needFinder({ needs: NEEDS, alike: {}, subjects: {}, unsaid: ["sick"] }, null);
const keys = (q: string, exact = false, typos = false) => (exact ? f.exact(q) : f.maybe(q, typos)).map((n) => n.key);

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
  const { needs, alike, unsaid } = JSON.parse(readFileSync(new URL("../../../../../data/needs_manual.json", import.meta.url), "utf8")) as Phrases, all = needFinder({ needs, alike: {}, subjects: {}, unsaid: [] }, null);
  for (const [key, phrases] of Object.entries(needs)) for (const p of phrases) assert.ok(all.exact(p).some((n) => n.key === key), `${key}: ${p}`);
  const every = new Set([needs, alike].flatMap((part) => Object.values(part).flat()));
  assert.deepEqual(unsaid.filter((p) => !every.has(p)), [], "an unsaid phrase written another way would be shown");
  // what the topics pin (ui/search/topics.ts) stays what it says
  for (const q of ["food", "washroom", "study", "coffee", "parking", "gym", "swimming", "shop", "service", "residence", "theatre", "sports", "sculpture", "outdoors", "emergency", "water", "atm", "bench", "automatic door", "ctrain", "bus", "bike rack"]) assert.deepEqual(all.exact(q, true), [], q);
});

/** Two needs' words on their own axes: coffee things, and things that broke. */
const V: Vectors = (() => {
  const on: Record<string, number[]> = { latte: [1, 0], iced: [1, 0], coffee: [1, 0], caffeine: [1, 0], laptop: [0, 1], broken: [0, 1], fix: [0, 1], computer: [0, 1], snapped: [0.6, 0.8] };
  const sum = (ws: string[]) => ws.reduce((v, w) => v.map((x, i) => x + (on[w]?.[i] ?? 0)), [0, 0]);
  return { find: (w) => (w in on ? Object.keys(on).indexOf(w) : undefined), of: (ws) => { const v = sum(ws), size = Math.hypot(...v); return size ? new Float32Array(v.map((x) => x / size)) : null; } };
})();

test("with vectors a need is also found by what its phrases mean, best first; words alone do without", () => {
  const by = needFinder({ needs: NEEDS, alike: { Vending: ["caffeine"] }, subjects: {}, unsaid: [] }, V), [first, ...more] = by.maybe("computer snapped");
  assert.equal(first.key, "IT Support Centre", "no word of it is in a phrase");
  assert.ok(first.fit >= SURE && more.every((n) => n.fit <= first.fit));
  assert.deepEqual(keys("computer snapped", false, true), []);
  assert.ok(by.maybe("caffeine").some((n) => n.key === "Vending"), "alike shows what a search means");
  assert.deepEqual(by.exact("caffeine"), [], "but is none of its phrases to find by words");
  assert.equal(by.maybe("latte mac hall").find((n) => n.key === "coffee")!.rest, "mac hall", "what the phrase leaves over is kept");
});

test("a need says which phrase it was found by, of its words' and its meaning's the better", () => {
  const n = needFinder({ needs: { Desk: ["computer", "zip fix"] }, alike: {}, subjects: {}, unsaid: [] }, V), by = (q: string) => n.maybe(q)[0].by;
  assert.deepEqual([by("broken laptop"), by("zip")], ["computer", "zip fix"], "no phrase has the first's words, no vector the second's");
  assert.deepEqual([f.exact("i am sick")[0], { key: "Clinic", by: "Clinic" }, f.exact("counsellor")[0]].map((x) => f.tells({ fit: 1, rest: "", ...x })), [false, false, true], "one unsaid, one the search itself");
});

test("a phrase that says only another kind's word is found by who types just that", () => {
  const by = needFinder({ needs: { Hub: ["want to coffee here"], cafe: ["need coffee"] }, alike: {}, subjects: {}, unsaid: [] }, V), of = (ns: { key: string }[]) => ns.map((n) => n.key);
  assert.deepEqual([of(by.maybe("latte")), of(by.maybe("iced coffee")), of(by.exact("want to coffee here", true))], [["cafe"], ["cafe"], ["Hub"]]);
});

test("a word may be mistyped when nobody knows it", () => {
  const by = needFinder({ needs: NEEDS, alike: {}, subjects: {}, unsaid: [] }, V);
  assert.deepEqual([by.odd("latte"), by.odd("lattte")], [false, true]);
  assert.deepEqual([f.odd("cappuccino"), f.odd("lost my phone")], [true, false], "without vectors, unless a phrase is near");
});

/** Said in other words than any phrase, by the need it is. */
const REAL = [["somewhere to warm up my lunch", "microwave"], ["i left my jacket somewhere", "Info Centre / Lost & Found"], ["my molar is aching", "Dental Choice"], ["my bicycle chain fell off", "The Bike Root"]] as const;
test("data/word_vectors.bin: needs no phrase has word for word, and a word it knows in every phrase", () => {
  const read = (name: string) => readFileSync(new URL(`../../../../../data/${name}`, import.meta.url)), raw = gunzipSync(read("word_vectors.bin"));
  const phrases = JSON.parse(read("needs_manual.json").toString()) as Phrases, vectors = readVectors(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer), all = needFinder(phrases, vectors);
  for (const [q, key] of REAL) {
    assert.deepEqual(all.exact(q), [], q);
    assert.ok(all.maybe(q).slice(0, 2).some((n) => n.key === key), `${q}: ${all.maybe(q).map((n) => n.key)}`);
  }
  for (const part of [phrases.needs, phrases.alike, phrases.subjects]) for (const [key, ps] of Object.entries(part)) for (const p of ps.filter((x) => words(x).some((w) => /^[a-z]{2,}$/.test(w)))) // "90.9" and "d2l" are found as typed
    assert.ok(vectors.of(words(p)), `${key}: "${p}" has no word in data/word_vectors.bin. Run scripts/fetch_word_vectors.py`);
});

test("money, food, a tutor, a home and someone to talk to are found by saying so", () => {
  const all = needFinder(JSON.parse(readFileSync(new URL("../../../../../data/needs_manual.json", import.meta.url), "utf8")) as Phrases, null);
  for (const [q, key] of [["i can't afford food", "Campus Food Bank"], ["broke this month", "Campus Food Bank"], ["broke this month", "Students' Union Office"], ["find a tutor", "Students' Union Office"],
    ["apartment near campus", "Students' Union Office"], ["someone to talk to", "Health and Wellness Clinic"]])
    assert.ok(all.exact(q).some((n) => n.key === key), `${q}: ${key}`);
  // its page says it is no counselling or crisis help
  assert.ok(!all.exact("someone to talk to").some((n) => n.key === "Student Support Program"));
});
