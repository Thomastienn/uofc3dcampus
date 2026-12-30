// Made-up figures: no value here is true of any place.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Finding } from "../../../../schema/findings.ts";
import { hintGuess, hintOf } from "../found.ts";
import { alike, listOf, shares, tints, type Cell, type Figure, type Run } from "./alike.ts";

const f = (label: string, value: Finding["value"], rest: Partial<Finding> = {}): Finding => ({ key: label, label, value, mark: "fact", sources: ["a"], ...rest });
const signal = { mark: "signal" as const, asOf: "Winter 2031" };
const names = (r: Figure | Run) => ("figures" in r ? [r.title, ...r.figures.map((x) => x.name)] : r.name);

test("names and values of one pattern are a table, its heading saying once what its figures share", () => {
  const { mark, asOf, blocks } = alike([
    f("Pools", 3, { mark: "signal" }),
    f("Lanes open at 8:00", "Mon 2, Tue 1,300", signal), f("Lanes open at 9:00", "Mon 4, Tue 6", signal), f("Lanes open at 10:00", "Mon 5, Tue 7", { ...signal, asOf: "Fall 2030" }),
    f("Lanes and swims of 1 to 5", "2 lanes, 30 swims a week", signal), f("Lanes and swims of over 5", "1 lane, 9 swims a week", signal), f("Lanes and swims of none", "3 lanes, 0 swims a week", signal),
  ]);
  assert.deepEqual([mark, asOf], ["Signal", undefined], "a tag all share goes on the topic, a date only some have does not");
  assert.deepEqual(blocks.map(names), ["Pools", ["Lanes open", "8:00", "9:00", "10:00"], ["Lanes and swims", "1 to 5", "Over 5", "None"]]);
  const [, open, sizes] = blocks as Run[];
  assert.deepEqual([open.asOf, open.figures.map((x) => x.asOf)], [undefined, ["Winter 2031", "Winter 2031", "Fall 2030"]], "a date that differs stays on each");
  assert.deepEqual([sizes.asOf, sizes.figures.map((x) => x.asOf)], ["Winter 2031", [undefined, undefined, undefined]]);
  assert.deepEqual(open.cells![0].map((c) => [c.col, c.say, c.n]), [["Mon", "2", 2], ["Tue", "1,300", 1300]]);
  assert.deepEqual(sizes.cells![0].map((c) => [c.col, c.n]), [["lanes", 2], ["swims a week", 30]]);
  assert.deepEqual(tints(open.cells!).slice(0, 2), [[0, 1], [2 / 1298, 4 / 1298]], "one scale where the columns count the same thing");
  assert.deepEqual(tints(sizes.cells!), [[0.5, 1], [0, 0.3], [1, 0]], "a scale per column where they count different things");
});

test("one name on several days is a table by day, and what is not known stays said", () => {
  const { blocks: [run] } = alike([f("Counted in a day", "5 on foot, bikes not known", { asOf: "2031-01-02" }), f("Counted in a day", "7 on foot, 2 bikes", { asOf: "2030-01-02" }), f("Counted in a day", "9 on foot, 1 bike", { asOf: "2029-01-02" })]);
  assert.deepEqual(names(run), ["Counted in a day", "2031-01-02", "2030-01-02", "2029-01-02"]);
  assert.deepEqual((run as Run).cells![0][1], { col: "bikes", say: "Not known", n: null });
  assert.ok((run as Run).figures.every((x) => !x.asOf), "the day is the row's name, not said again");
});

test("what fits no pattern stays as it is", () => {
  const two = [f("Lanes open at 8:00", 2), f("Lanes open at 9:00", 4)];
  assert.deepEqual(alike(two).blocks.map(names), ["Lanes open at 8:00", "Lanes open at 9:00"], "two are no table");
  assert.deepEqual(alike([...two, f("Lanes open at 10:00", "Closed")]).blocks.length, 3, "nor are a number and a text");
  assert.deepEqual(alike([...two, f("Lanes open at 10:00", null, { mark: "unknown" })]).blocks.length, 3);
  assert.deepEqual(alike([f("Planned", "A"), f("Planned", "B"), f("Planned", "C")]).blocks.length, 3);
});

test("a guess among facts keeps its tag: it is not in one table with them", () => {
  const blocks = alike([f("Lanes open at 8:00", 2, { mark: "guess" }), ...["9:00", "10:00", "11:00"].map((t, i) => f(`Lanes open at ${t}`, i))]).blocks;
  assert.equal(blocks.length, 2);
  assert.equal((blocks[0] as Figure).mark, "Guess");
});

test("a sentence three or more share is said once, and no fact is lost", () => {
  const { blocks, notes } = alike([f("Snow", 1, { note: "Two stations. Read daily.", asOf: "2030" }), f("Rain", 2, { note: "Two stations.", asOf: "2030" }), f("Wind", 3, { note: 'Two stations. It noted: "Broken. Fixed."', asOf: "2030" }), f("Sun", 4)]);
  assert.deepEqual(notes, []);
  const run = blocks[0] as Run;
  assert.deepEqual([run.title, run.asOf, run.notes, run.figures.map((x) => x.notes)], [undefined, "2030", ["Two stations."], [["Read daily."], [], ['It noted: "Broken. Fixed."']]]);
  assert.equal(names(blocks[1]), "Sun");
});

test("a list in one value is rows, with bars for plain amounts only", () => {
  const rows = (v: string) => listOf(f("x", v))?.map((r) => [r.name, r.say, r.share]);
  assert.deepEqual(rows("halls 75%, stairs 5%"), [["Halls", "75%", 0.75], ["Stairs", "5%", 0.05]]);
  assert.deepEqual(rows("Tier 1: 1,000; Tier 2: 500"), [["Tier 1", "1,000", 1], ["Tier 2", "500", 0.5]]);
  assert.deepEqual(listOf(f("x", "Cells $2 million, 9 awards; Rocks, all $500 thousand, 1 award")), [{ name: "Cells", say: "$2 million", more: "9 awards", share: 1 }, { name: "Rocks, all", say: "$500 thousand", more: "1 award", share: 0.25 }]);
  assert.deepEqual(rows("Help desk (204); Lab (A B) (12)"), [["Help desk", "(204)", undefined], ["Lab (A B)", "(12)", undefined]], "in brackets it may be a room");
  assert.deepEqual(rows("Wing A: 1968; Wing B: 1982"), [["Wing A", "1968", undefined], ["Wing B", "1982", undefined]], "a year is no amount");
  for (const v of ["Opened by 1970, at a cost of $672,000", "Free, 24 hours a day: call 555", "76 of 243, Mon 11:30", "One thing"]) assert.equal(rows(v), undefined, v);
});

test("bars run to their whole, else to the longest, and say nothing where all are the same or one is below 0", () => {
  const cells = (...ns: number[]): Cell[] => ns.map((n) => ({ col: "", say: String(n), n }));
  assert.deepEqual(shares(cells(5, 10)), [0.5, 1]);
  assert.deepEqual(shares([{ col: "", say: "5 of 20", n: 5, of: 20 }]), [0.25]);
  for (const none of [cells(9, 9), cells(0, 0), cells(-3, 4)]) assert.ok(shares(none).every((x) => x === undefined));
});

test("a closed heading's line fits a phone whole", () => {
  const part = (title: string, label: string) => ({ topic: "t", title, findings: [f(label, 12)] }), hint = (...parts: ReturnType<typeof part>[]) => hintOf({ title: "x", parts });
  assert.equal(hint(part("Study places open late", "a"), part("Safety", "b"), part("Walks", "c")), "Study places open late, safety, walks");  assert.equal(hint(part("Pools", "Lanes")), "Lanes: 12");
  assert.equal(hint(part("Pools", "Outside doors that open by themselves or by a button")), "Pools");
  const near = (value: string) => hintOf({ title: "x", parts: [{ topic: "t", title: "Walks", findings: [f("Nearest washroom", value)] }] });
  assert.equal(near("AB 227W, floor 02, under a minute"), "Nearest washroom: AB 227W, floor 02"); // which one counts more than the time
  assert.equal(near("Stevenson, Raines, Barrett, Hutton and Seton"), "Nearest washroom"); // a list is never cut short: it would read as whole
});

test("a closed heading's line marks the figure it quotes only where that is a guess", () => {
  const part = (label: string, mark: Finding["mark"]) => ({ topic: "t", title: "Pools", findings: [f(label, 12, { mark })] }), cut = (...parts: ReturnType<typeof part>[]) => hintGuess({ title: "x", parts });
  assert.deepEqual(cut(part("Lanes", "guess")), ["Lanes: ", "12"]);
  assert.equal(cut(part("Lanes", "fact")), undefined);
  assert.equal(cut(part("Lanes", "guess"), part("Swims", "guess")), undefined); // names topics, quotes no figure
  assert.equal(cut(part("Outside doors that open by themselves or by a button", "guess")), undefined); // too long: only its topic is named
});
