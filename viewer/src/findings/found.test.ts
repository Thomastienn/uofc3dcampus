import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { methodSay } from "../campus/facts/sources.ts";
import { colorOf, legend, type Facts } from "../campus/modes/mapModes.ts";
import { latLonToWorld } from "../campus/model.ts";
import { fixture } from "./fixture.test.ts";
import { amount, asksTeaching, findAwards, foundSources, groupsOf, quoteOf, yearSays, type Found, type FoundIndex } from "./found.ts";
import { caption, charts, runs, scale } from "./figures/series.ts";
import { countTags, spotRef } from "./spots.ts";
import { foundAt } from "./useFound.ts";

const DIR = mkdtempSync(join(tmpdir(), "found-")) + "/";
after(() => rmSync(DIR, { recursive: true }));
const BUILDINGS = ["ST", "MS", "SA", "SB"];
const load = <T = Found>(f: string): T => JSON.parse(readFileSync(`${DIR}found/${f}.json`, "utf8"));
/** Bakes these topics, four main campus buildings and one elsewhere. */
function bake(topics: ReturnType<typeof fixture>, offices?: object, awards?: object, staff?: object, teachers?: object) {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR + "sections", { recursive: true });
  const component = (b: string) => ({ component: b === "HSC" ? 1 : 0 });
  writeFileSync(DIR + "layout.json", JSON.stringify({ buildings: Object.fromEntries([...BUILDINGS, "HSC"].map((b) => [b, component(b)])) }));
  writeFileSync(DIR + "sections/1.json", JSON.stringify({ sections: [{ subject: "CPSC", number: "219", instructors: ["Made Up,"] }, { subject: "MATH", number: "211", instructors: ["No Office"] }] }));
  if (offices) writeFileSync(DIR + "instructor_offices.json", JSON.stringify(offices));
  if (awards) writeFileSync(DIR + "awards.json", JSON.stringify(awards));
  if (staff) writeFileSync(DIR + "staff.json", JSON.stringify(staff));
  if (teachers) writeFileSync(DIR + "instructor_staff.json", JSON.stringify({ people: teachers }));
  if (topics.length) mkdirSync(DIR + "findings");
  for (const t of topics) writeFileSync(`${DIR}findings/${t.topic}.json`, JSON.stringify(t));
  execFileSync("node", [new URL("../../bake/findings.ts", import.meta.url).pathname, DIR], { stdio: ["ignore", "ignore", "ignore"] });
}

test("no findings: an index of nothing, and a card with nothing", () => {
  bake([]);
  assert.deepEqual(load<FoundIndex>("index"), { files: [], modes: {} });
  assert.deepEqual(groupsOf(null, "ST"), []);
  assert.deepEqual(foundSources(undefined, ["ST"]), []);
  assert.deepEqual(yearSays(null, 2010), []);
});

test("each place gets its own file, with only the sources and methods it needs", () => {
  bake(fixture(BUILDINGS), { "Made Up": { building: "ST", room: "140", url: "https://example.org/o", read: "2026-12-21" }, "Someone Else": { url: "x", read: "2026-12-21" } });
  assert.deepEqual(load<FoundIndex>("index").files.sort(), ["MS", "SA", "SB", "ST", "campus", "courses/CPSC", "rooms/ST", "spots"]);
  assert.deepEqual(readdirSync(DIR + "found/courses"), ["CPSC.json"]);
  const room = load("rooms/ST");
  assert.equal(groupsOf(room, "ST 140")[0].parts[0].findings[0].label, "Last renovated"); // written "st 140" there
  assert.deepEqual([Object.keys(room.sources), Object.keys(room.methods)], [["history/a"], []]);
  assert.deepEqual(Object.keys(load("courses/CPSC").offices!), ["Made Up"]); // no list of everyone's offices
});

test("teaching award winners are in the campus file alone, and a search for them is told from one for scholarships", () => {
  bake([]);
  mkdirSync(DIR + "records");
  const years = [{ year: "2025-26", url: "https://example.org/t", winners: [{ name: "Made Up", faculty: "Arts", award: "winner" }] }];
  writeFileSync(DIR + "records/teaching_awards.json", JSON.stringify({ years }));
  execFileSync("node", [new URL("../../bake/findings.ts", import.meta.url).pathname, DIR], { stdio: "ignore" });
  assert.deepEqual(load("campus").teaching, years);
  assert.deepEqual(load<FoundIndex>("index").files, ["campus"]);
  for (const q of ["teaching awards", "teaching excellence", "best professors", "best prof", "award winning teachers", "awards for teaching"]) assert.equal(asksTeaching(q), true, q);
  for (const q of ["awards", "teaching", "scholarships", "best coffee", "professor lee", "bubble tea", "teaching assistant", "teacher education awards", "awards for teaching students"]) assert.equal(asksTeaching(q), false, q);
});

test("a course's file has the staff card of its own teachers alone, and none of someone the directory dropped", () => {
  const made = { name: "Made Up", jobs: [{ title: "Professor" }], url: "https://example.org/made-up", source: "profiles" };
  const staff = { sources: {}, people: [made, { ...made, name: "Someone Else", url: "https://example.org/else" }] };
  bake([], undefined, undefined, staff, { CPSC: { "Made Up": { name: made.name, url: made.url }, "Gone Now": { name: "Gone Now", url: "https://example.org/gone" } } });
  assert.deepEqual(load("courses/CPSC").staff, { "Made Up": made });
  assert.deepEqual(load("staff"), staff); // and the directory says nothing of courses
});

test("a single award is on its department's building and on campus, with its source, and is found by topic or person", () => {
  const award = { funder: "NSERC", id: "1", title: "Salt in water", holder: "Made Up", program: "Discovery", department: "Chemistry", building: "ST", dollars: 1200 };
  bake([], undefined, { sources: { NSERC: { name: "Made-up funder", url: "https://example.org/n", licence: null, read: "2026-12-21", made: "2025" } }, awards: [award, { ...award, id: "2", title: null, building: null }] });
  assert.deepEqual([load("ST").awards!.length, load("campus").awards!.length, load<FoundIndex>("index").files.includes("SA")], [1, 2, false]);
  assert.deepEqual(foundSources(load("ST"), ["ST"]).map((r) => [r.what, r.source, r.kind]), [["Research awards", "Made-up funder", "fact"]]);
  const all = load("campus").awards!;
  assert.deepEqual([findAwards(all, "salt").length, findAwards(all, "made chem").length, findAwards(all, "pepper").length, findAwards(all, " ").length], [1, 2, 0, 2]);
});

test("a residence, a spot as it has no floor plan, has a file and a card like a building's", () => {
  const history = fixture([]).find((f) => f.topic === "history")!;
  bake([{ ...history, places: {}, spots: [{ id: "CR", kind: "residence", name: "Crowsnest Hall", findings: history.places.ST }] }]);
  assert.deepEqual(load<FoundIndex>("index").files, ["CR"]);
  assert.deepEqual(foundAt({ kind: "residence", name: "Crowsnest Hall", sub: "Residence", x: 0, z: 0, spotId: "CR" }), { file: "CR", key: "CR" });
  assert.equal(groupsOf(load("CR"), "CR")[0].title, "Past and planned");
});

test("a card's headings come in one order, whatever the topics' order, and its sources say how", () => {
  bake(fixture(BUILDINGS).reverse());
  const st = load("ST");
  assert.deepEqual(groupsOf(st, "ST").map((g) => g.title), ["Rooms and classes", "Past and planned", "Energy and nature"]);
  const rows = foundSources(st, ["ST"]), guess = rows.filter((r) => r.kind === "guess");
  assert.deepEqual(guess.map((r) => [r.what, r.source]), [["Energy per m²", "Made-up register"], ["Energy per m²", "Made-up survey"]]);
  assert.equal(methodSay(guess[0].method!), "The made-up total divided by the floor area; not tested; wrong if the floor area changed since.");
  assert.match(guess[0].date, /^2023\/24 · read .*2026( \(.* ago\))? · Example Licence$/);
  assert.deepEqual(rows.filter((r) => r.kind === "signal").map((r) => r.what), ["Classroom seats"]);
  assert.equal(rows.find((r) => r.kind === "unknown")!.note, "This source does not say.");
});

test("a closed heading answers with the most telling figure its place has, and says where that is a guess", () => {
  const say = (title: string, ...figures: [key: string, value: string | number | null, mark?: "guess"][]) =>
    quoteOf({ title, parts: [{ topic: "t", title: "T", findings: figures.map(([key, value, mark]) => ({ key, label: key, value, mark: mark ?? "fact", sources: [] })) }] });
  const fact = (say: string) => ({ say, guess: false });
  assert.deepEqual(say("Rooms and classes", ["study-places", 12], ["classroom-seats", 1127]), fact("1,127 seats"));
  assert.deepEqual(say("Rooms and classes", ["nearest-washroom", "MS 227W, floor 02, under a minute", "guess"]), { say: "Washroom: MS 227W", guess: true });
  assert.deepEqual(say("Past and planned", ["built", "November 1963 to November 1964; September 2016 (expansion)"]), fact("Built 1964"), "when it was done, not when it was added to");
  assert.deepEqual(say("Access and safety", ["step-free", null], ["assembly-point", "Scurfield Hall (Atrium)"]), fact("Where to gather"), "a figure not known is passed over");
  assert.deepEqual(say("People and research", ["units", "French Centre (302)"]), fact("French Centre"));
  assert.deepEqual(say("People and research", ["units", "Chemistry, department office (605); Physics and Astronomy, department office (605)"]), fact("2 offices"));
  assert.deepEqual(say("People and research", ["units", "Biomedical Engineering, department office (208)"]), fact("1 office"));
  assert.deepEqual([say("Rooms and classes", ["study-places", 1]), say("Past and planned", ["permits", 1])], [fact("1 study place"), fact("1 permit")]);
  assert.equal(say("Energy and nature", ["solar-power", "43.4 kW on the roof"]), undefined);
});

test("a topic the app has no heading for still shows, last", () => {
  const f: Found = { topics: [{ topic: "zebra", title: "Z", by: { ST: [{ key: "k", label: "L", value: 1, mark: "fact", sources: [] }] } }, ...[{ topic: "power", title: "Power", by: { ST: [{ key: "k", label: "L", value: 1, mark: "fact" as const, sources: [] }] } }]], sources: {}, methods: {} };
  assert.deepEqual(groupsOf(f, "ST").map((g) => g.title), ["Energy and nature", "More about it"]);
});

test("a map mode needs a number for most main campus buildings, and 0 is one", () => {
  bake(fixture(["ST", "MS", "HSC"]));
  assert.deepEqual(load<FoundIndex>("index").modes, {});
  bake(fixture(BUILDINGS));
  const { modes } = load<FoundIndex>("index"), facts = { found: { energy: { unit: "%", values: { ...modes.energy!.values, SB: 0 } } } } as unknown as Facts;
  const keys = legend("energy", undefined, facts.found), unknown = keys.at(-1)!.color;
  assert.equal(keys.at(-1)!.label, "Not known");
  assert.equal(colorOf("energy", "HSC", facts), unknown);
  assert.notEqual(colorOf("energy", "SB", facts), unknown);
  assert.ok(keys.some((k) => k.color === colorOf("energy", "SB", facts)));
  assert.equal(colorOf("energy", "ST", { ...facts, found: null }), unknown); // not in yet
});

test("the year's card says only what has a figure for that year", () => {
  bake(fixture(BUILDINGS));
  assert.deepEqual(yearSays(load("campus"), 2010).map((x) => [x.name, x.value]), [["Students", "22,222"]]);
  assert.deepEqual(yearSays(load("campus"), 1999), []);
  const decades: Found = { topics: [{ topic: "growth", title: "G", by: { campus: [{ key: "area-by-decade", label: "L", value: 1, mark: "guess", sources: [], series: [{ points: [[2010, 5]] }] }] } }], sources: {}, methods: {} };
  assert.deepEqual(yearSays(decades, 2010), []); // a decade's figure is not that year's
});

test("a chart is cut at a skipped year, and says so and where the counting changed", () => {
  const [{ series }] = fixture(["ST"])[0].places.ST, [c] = charts(series!, "kWh");
  assert.deepEqual(runs(series![0]).map((r) => r.map(([y]) => y)), [[2012, 2013, 2014], [2017, 2018]]);
  assert.equal(caption(c), "150 kWh in 2012, 120 kWh in 2018. No figure for 2015 to 2016. A new line starts in 2020, as the two do not compare. By meter: 90 kWh in 2020, 101 kWh in 2023.");
  assert.equal(runs({ points: [[2001, 1], [2006, 2], [2011, 3]] }).length, 1); // a census: no gaps
  assert.equal(runs({ points: [[2001, 1]] }).length, 1);
  assert.equal(charts([{ unit: "m²", points: [[2001, 1]] }, { unit: "ft²", points: [[2002, 2]] }]).length, 2);
  assert.deepEqual([scale([{ points: [[2001, 3], [2002, 90]] }]).low, scale([{ points: [[2001, 80], [2002, 90]] }]).low], [0, 80]);
});

test("a spot is where its source says, and says what is not known", () => {
  const [aed, ms, phone] = fixture([]).find((f) => f.topic === "safety")!.spots;
  const home = { id: "ST", center: [1, 2], floors: [{ id: "ST/F01", level: "01", rooms: [["140", 10, 20]] as [string, number, number][] }] };
  const room = spotRef(aed, home)!, middle = spotRef({ ...aed, room: "999" }, home)!, building = spotRef(ms, { ...home, id: "MS", floors: [] })!;
  assert.deepEqual([room.x, room.z, room.floorId, room.within], [10, 20, "ST/F01", undefined]);
  assert.deepEqual([middle.x, middle.within, middle.floorId], [1, "ST", "ST/F01"]);
  assert.match(middle.sub, /exact place not known/);
  assert.match(building.sub, /floor and exact place not known/);
  assert.match(spotRef({ ...aed, room: "999", where: "By the stairs" }, home)!.sub, / · By the stairs · the pin is the middle of the building$/);
  assert.deepEqual([spotRef(phone)!.x, spotRef(phone)!.z], latLonToWorld(...phone.at!));
  assert.equal(spotRef(ms), undefined); // its building is not loaded
  assert.equal(spotRef({ ...phone, kind: "bird-box" }), undefined);
});

test("a street count's tag says what was counted, and when", () => {
  bake(fixture(BUILDINGS));
  assert.deepEqual(countTags(load("spots")).map(([p, text]) => [p.kind, text]), [["count", "12,345 vehicles a day, 2022"]]);
  const tag = (kind: string, finding: object) => countTags({ topics: [{ topic: "counts", title: "", by: { s: [{ label: "", mark: "fact", sources: [], ...finding }] } }], spots: [{ id: "s", kind, name: "Example Gate", at: [51.079, -114.133] }], sources: {}, methods: {} } as never).map(([, text]) => text);
  assert.deepEqual(tag("foot-count", { key: "foot-count-september", value: 9446, asOf: "2016-09" }), ["9,446 on foot, 2016"]);
  assert.deepEqual(tag("junction-count", { key: "junction-count", label: "Counted in 6 hours of one day", value: "91 on foot, 56 bikes, 6,019 vehicles", asOf: "2025-10-02" }), ["91 on foot, 56 bikes, 6,019 vehicles in 6 hours, 2025"]);
  assert.deepEqual(tag("busy-spot", { key: "walks-share", value: 22.4, unit: "%", mark: "guess" }), [], "a guess about walks is no count");
});

test("amounts read as printed", () => {
  assert.deepEqual([amount(12340, "students"), amount(45, "%"), amount(1200, "CAD"), amount(1966, "year"), amount("1966 to 1970"), amount(1129.6, "million $")], ["12,340 students", "45%", "$1,200", "1966", "1966 to 1970", "$1,129.6 million"]);
  const oxides = { topics: [{ topic: "power", title: "Power", by: { campus: [{ key: "nox", label: "Nitrogen oxides from the plant", value: 53, unit: "t", mark: "fact" as const, sources: [], series: [{ points: [[2010, 50]] as [number, number][] }] }] } }], sources: {}, methods: {} };
  assert.deepEqual(yearSays(oxides, 2010).map((x) => [x.name, x.value]), [["Nitrogen oxides from the plant", "50 t"]]); // a unit is dropped only where the label says it as a word
});
