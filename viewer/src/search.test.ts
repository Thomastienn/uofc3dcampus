import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { fromCampusIso } from "./campus/facts/hours/hours.ts";
import type { CampusScene } from "./campus/scene";
import { placeRef, type Places } from "./map/places/places.ts";
import { words } from "./map/places/query/match.ts";
import { readVectors, type Vectors } from "./map/places/query/meaning.ts";
import { needFinder, type Needs, type Phrases } from "./map/places/query/needs.ts";
import { campusSearch, type Results } from "./search.ts";
import { findRecent } from "./ui/search/recent/recent.ts";
import { hitKey, spotName, ui, type Hit, type PoiRef } from "./ui/store.ts";

const DATA = new URL("../../data/", import.meta.url), KEPT = readFileSync(new URL("search.data.fixture.json", import.meta.url), "utf8");
/** A file of data/: as it was when these tests were written, for those that are read again by themselves. */
const read = (f: string) => JSON.parse(KEPT)[f] ?? JSON.parse(readFileSync(new URL(f, DATA), "utf8"));

const building = (id: string, name: string, x: number, rooms: [string, number, number, string, 1?][] = []) =>
  ({ id, name, entry: { center: [x, 0] }, floors: [{ id: `${id}/F01`, level: "01", rooms }] });
const campus = { buildings: () => [
  building("ES", "Earth Sciences", 100, [["162", 100, 0, "n1"], ["170", 101, 0, "n2", 1]]),
  building("LSIH", "Life Sciences Innovation Hub", 50),
  building("ENG", "Engineering Block G", 300), building("ENA", "Engineering Block A", 20),
  building("MH", "MacEwan Hall", 200, [["162", 200, 0, "n3"]]),
], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene;
const s = campusSearch(campus, () => ({ x: 0, z: 0 }));
const place = (kind: string, name: string, sub: string, x: number) => ({ kind, name, sub, x, z: 0 }) as Parameters<typeof s.add>[0][number];
s.add([
  place("lot", "Lot 10", "Parking", 400), place("lot", "Lot 10", "Parking", 400), place("lot", "Alberta Innovates", "Parking", 90),
  place("art", "L-Straddle", "Public art", 30), place("station", "University station", "Train station", 500),
  place("residence", "International House", "Residence", 600), place("cafe", "Tim Hortons", "Café · MSC floor 01", 250),
  place("cafe", "Good Earth", "Café · ES floor 01", 80), place("stop", "Bus Terminal", "Bus stop 5408 · Routes 9", 700),
]);
const name = (h: Hit) => ("id" in h ? h.id : spotName(h));
const names = (q: string) => s.search(q).map(name);

test("search matches at word starts, best first, misses out", () => {
  assert.deepEqual(names("lot"), ["Lot 10"], "one Lot 10 though added twice; no letters scattered over LSIH or Alberta Innovates");
  assert.deepEqual(names("statio"), ["University station"]);
  assert.deepEqual(names("interna"), ["International House"]);
  assert.equal(names("ES")[0], "ES");
  assert.equal(names("eng")[0], "ENG");
  assert.deepEqual(names("machall"), ["MH", "MH 162"]);
  assert.deepEqual(names("es 162"), ["ES 162"]);
  assert.deepEqual(names(" "), []);
  assert.equal(names("lo")[0], "Lot 10", "a name beats a category word: the washroom's \"loo\" comes after");
});

test("category words find their kind, nearest first; stop numbers find their stop", () => {
  assert.deepEqual(names("coffee"), ["Good Earth", "Tim Hortons"]);
  assert.deepEqual(names("toilet"), ["ES 170"]);
  assert.equal(names("loo")[0], "ES 170", "the whole category word beats letters scattered over names");
  assert.deepEqual(names("5408"), ["Bus Terminal"]);
  assert.equal((s.search("coffee")[0] as PoiRef).sub, "Café · ES floor 01 · 80 m");
});

test("a room is found by its building's name, under the buildings; a start lists no buildings", () => {
  assert.deepEqual(names("earth 162"), ["ES 162"]);
  assert.deepEqual(names("earth"), ["ES", "Good Earth", "ES 162", "ES 170"], "names first, then the rooms");
  assert.deepEqual(s.search("earth", true).map(name), ["Good Earth", "ES 162", "ES 170"]);
  assert.deepEqual(s.search("engin", true), []);
});

test("one typo still finds it: a swapped, wrong or extra letter", () => {
  assert.equal(names("macewna")[0], "MH");
  assert.equal(names("eerth scie")[0], "ES");
  assert.equal(names("statiion")[0], "University station");
  assert.deepEqual(names("zzzz"), []);
});

test("equal matches list nearest first; query words match across name, category and context", () => {
  assert.deepEqual(names("162"), ["ES 162", "MH 162"], "a room number without its building");
  assert.deepEqual(names("es"), ["ES", "Good Earth", "ES 162", "ES 170"], "the building, what is in it, then its rooms");
  assert.deepEqual(names("washroom in es"), ["ES 170"]);
  assert.deepEqual(names("toilet earth"), ["ES 170"]);
  assert.deepEqual(names("coffee es"), ["Good Earth"]);
  assert.deepEqual(names("room 162 mac"), ["MH 162"]);
  assert.deepEqual(names("bus 9"), ["Bus Terminal"]);
});

test("a category word lists its whole kind nearest first, whatever their names say", () => {
  const w = campusSearch(campus, () => ({ x: 0, z: 0 }));
  const water = (name: string, x: number) => ({ name, floorId: null, x, z: 0, floorConfirmed: true, source: "" });
  w.setAmenities({ formatVersion: 1, credits: [], allGender: [], gendered: [],
    water: [water("Water fountain", 300), water("Bottle refill station", 10), water("Water tap", 200), water("Bottle refill station", 100)] });
  const xs = (q: string) => w.search(q).map((h) => (h as PoiRef).x);
  assert.deepEqual(xs("water"), [10, 100, 200, 300]);
  assert.deepEqual(xs("drinking water"), [10, 100, 200, 300]);
  assert.deepEqual(xs("tap"), [200]);
  assert.deepEqual(xs("fountain"), [10, 100, 200, 300]);
  w.add([place("cafe", "Coffee Co", "Café", 900), place("cafe", "Café Lisboa", "Café", 850)]);
  assert.deepEqual(w.search("coffee").map(name), ["Café Lisboa", "Coffee Co"]);
  assert.deepEqual(w.search("cafe").map(name), ["Café Lisboa", "Coffee Co"]);
  assert.equal(w.search("coffee co").map(name)[0], "Coffee Co", "a name still wins on words that are not its kind's");
});

test("a name spelled out whole comes first though one of its words is its kind's", () => {
  const w = campusSearch(campus, () => ({ x: 0, z: 0 }));
  w.add([place("gym", "Gold Fitness Alcove", "Gym", 10), place("gym", "Gold Gym", "Gym", 20), place("gym", "Red Gym", "Gym", 5)]);
  assert.deepEqual(w.search("gold gym").map(name), ["Gold Gym", "Gold Fitness Alcove"]);
  assert.deepEqual(w.search("gym").map(name), ["Red Gym", "Gold Fitness Alcove", "Gold Gym"], "the kind alone still lists nearest first");
});

test("the name OpenStreetMap gives is a name, not a category word", () => {
  const w = campusSearch(campus, () => ({ x: 0, z: 0 })), mapped = (tags: Record<string, string>) => ({ osm: "n1", edited: "2026-01-01", tags });
  w.add([place("gym", "Gold Fitness Alcove", "Gym", 10), { ...place("gym", "Gold Gym", "Gym", 20), placeId: "gold" }, { ...place("gym", "Racquet Centre", "Gym", 30), placeId: "racquet" }]);
  w.setOsm({ formatVersion: 1, fetched: "2026-12-17", places: { gold: mapped({ name: "Gold Gym" }), racquet: mapped({ name: "Racquet Centre", old_name: "Squash Hall" }) }, washrooms: {}, buildings: {}, lots: {} });
  assert.deepEqual(w.search("gold gym").map(name), ["Gold Gym", "Gold Fitness Alcove"]);
  assert.deepEqual(w.search("squash hall").map(name), ["Racquet Centre"], "its other names find it too");
});

test("places, washrooms and buildings are found by what OpenStreetMap says of them", () => {
  const w = campusSearch(campus, () => ({ x: 0, z: 0 }));
  w.add([{ ...place("food", "Green Bowl", "Food", 40), placeId: "bowl" }, place("food", "Grill", "Food", 10)]);
  const found = (q: string) => w.search(q).map(name);
  assert.deepEqual(found("vegan"), []);
  const tagged = (tags: Record<string, string>) => ({ osm: "n1", edited: "2026-01-01", tags });
  w.setOsm({ formatVersion: 1, fetched: "2026-12-17", lots: {},
    places: { bowl: tagged({ "diet:vegan": "yes", outdoor_seating: "yes" }) },
    washrooms: { "ES 170": tagged({ changing_table: "yes" }) },
    buildings: { LSIH: tagged({ old_name: "Biosciences Annex" }) } });
  assert.deepEqual(found("vegan"), ["Green Bowl"], "after an index built without the tags");
  assert.deepEqual(found("patio"), ["Green Bowl"]);
  assert.deepEqual(found("changing table"), ["ES 170"]);
  assert.deepEqual(found("biosciences"), ["LSIH"]);
});

test("doors, benches and bike racks are found by kind, and a door by its building", () => {
  const w = campusSearch(campus, () => ({ x: 0, z: 0 }));
  const at = (kind: "door" | "bench" | "bike", x: number, b?: string) => ({ kind, x, z: 0, oid: x, ...(b && { b }) });
  w.setAmenities({ formatVersion: 1, credits: [], allGender: [], gendered: [], water: [],
    points: [at("door", 90, "ES"), at("door", 20, "MH"), at("bench", 60), at("bench", 5), at("bike", 40)] });
  const found = (q: string) => w.search(q, true).map((h) => `${name(h)} ${(h as PoiRef).x}`);
  assert.deepEqual(found("automatic door"), ["Automatic door (MH) 20", "Automatic door (ES) 90"]);
  assert.deepEqual(found("automatic door es"), ["Automatic door (ES) 90"]);
  assert.deepEqual(found("bench"), ["Bench 5", "Bench 60"]);
  assert.deepEqual(found("bike rack"), ["Bike rack 40"]);
});

test("best keeps only the hits matching as well as the first (Show all on map)", () => {
  assert.deepEqual(s.search("162").map(name), ["ES 162", "MH 162"]);
  assert.deepEqual(s.search("earth", true, true).map(name), ["Good Earth"], "the rooms found by context alone are left out");
  assert.deepEqual(s.search("coffee", true, true).map(name), ["Good Earth", "Tim Hortons"]);
});

test("a unit inside finds its building, which says why; never over a building, room or place by its own name", () => {
  const b = (id: string, name: string, x: number, rooms: [string, number, number, string][] = []) => building(id, name, x, rooms);
  const c = { buildings: () => [
    b("TFDL", "Taylor Family Digital Library", 100), b("SB", "Science B", 200, [["148", 200, 0, "n1"]]),
    b("PHY", "Physics Annex", 900), b("NG", "Nickle Arts", 950),
  ], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene;
  const u = campusSearch(c, () => ({ x: 0, z: 0 }));
  u.add([place("service", "Student Success Centre", "Student service · TFDL floor 03, room 302", 100)]);
  u.setInside({ TFDL: ["Nickle Galleries", "Student Success Centre", "Digital Media Commons"], SB: ["Department of Physics and Astronomy, main office", "Physics Help Room"] });
  const hits = (q: string) => u.search(q).map((h) => `${name(h)}${"id" in h ? ` (${h.sub})` : ""}`);
  assert.deepEqual(hits("Nickle Galleries"), ["TFDL (TFDL · Nickle Galleries · 100 m)"]);
  assert.deepEqual(hits("nickle"), ["NG (NG · 950 m)", "TFDL (TFDL · Nickle Galleries · 100 m)"], "the building named so first, though farther");
  assert.deepEqual(hits("physics"), ["PHY (PHY · 900 m)", "SB (SB · Physics Help Room · 200 m)"], "one line per building: its best-matching unit");
  assert.deepEqual(hits("student success"), ["Student Success Centre"], "already a place with a room: not listed again as a unit");
  assert.deepEqual(hits("media tfdl"), ["TFDL (TFDL · Digital Media Commons · 100 m)"], "a unit with its building's code");
  assert.deepEqual(hits("taylor"), ["TFDL (TFDL · 100 m)"], "by its own name the building lists as itself, once");
  assert.deepEqual(hits("sb"), ["SB (SB · 200 m)", "SB 148"]);
  assert.deepEqual(u.search("physics", true), [], "a route's start lists no buildings, by unit either");
});

test("ofKind lists every room and place of the kinds asked for, with no distance: what Nearest ranks", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  u.add([place("cafe", "Good Earth", "Café · ES floor 01", 80), place("food", "A&W", "Food · MSC floor 02", 250), place("study", "Open Area", "Study spot · 8 seats", 10)]);
  const kinds = (...k: Parameters<typeof u.ofKind>[0]) => u.ofKind(k).map((x) => [spotName(x), "kind" in x ? x.sub : x.note]);
  assert.deepEqual(kinds("washroom"), [["ES 170", "Washroom · gender not listed"]]);
  assert.deepEqual(kinds("allGender", "water"), [], "no amenities.json: no source says");
  u.setAmenities({ formatVersion: 1, credits: [], allGender: [{ b: "ES", room: "170" }], gendered: [],
    water: [{ name: "Bottle refill", floorId: null, x: 5, z: 0, floorConfirmed: true, source: "" }] });
  assert.deepEqual(kinds("allGender"), [["ES 170", "All-gender washroom"]]);
  assert.deepEqual(kinds("water"), [["Bottle refill", "Drinking water · outdoors"]]);
  assert.deepEqual(kinds("food", "cafe").map((x) => x[0]), ["Good Earth", "A&W"]);
  assert.deepEqual(kinds("study"), [["Open Area", "Study spot · 8 seats"]]);
});

test("the quiet rooms, treadmill desks and collections come first for the words people type", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  u.add((read("places.json") as Places).places.map(placeRef));
  const first = (q: string, n: number) => u.search(q).slice(0, n).map(name).sort();
  const calm = ["MSC 171", "MSC 450", "TFDL 160G", "TFDL 355D"].map((r) => `Sensory-friendly room (${r})`);
  for (const q of ["quiet room", "quiet", "calm", "sensory", "sensory room"]) assert.deepEqual(first(q, 4), calm, q);
  for (const q of ["treadmill", "treadmill desk"]) assert.ok(first(q, 4).every((n) => n.startsWith("Treadmill desks (")), q);
  for (const q of ["fossils", "fossil", "minerals", "collections"]) assert.deepEqual(first(q, 1), ["Science Collections Room"], q);
});

test("same-name places stacked on two floors both stay; a repeat on one floor still folds", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  const on = (floorId: string) => ({ ...place("study", "Breakout Room", "Study spot", 25), floorId });
  u.add([on("EEEL/F02"), on("EEEL/F03"), on("EEEL/F03")]);
  assert.deepEqual(u.ofKind(["study"]).map((x) => (x as PoiRef).floorId), ["EEEL/F02", "EEEL/F03"]);
});

/** Search over the campus's real buildings, what is in them and its places, seen from the middle of campus. floors: made up, by building; the rest have no rooms. from: its places. */
function real(floors: Record<string, unknown[]> = {}, from = read("places.json") as Places) {
  const at = read("layout.json").buildings as Record<string, { center: [number, number] }>;
  const bs = (read("campus.json").buildings as { id: string; names: string[] }[]).filter((b) => at[b.id])
    .map((b) => ({ id: b.id, name: b.names[0], entry: { center: at[b.id].center }, floors: floors[b.id] ?? [] }));
  const u = campusSearch({ buildings: () => bs, current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  u.add(from.places.map(placeRef));
  u.setInside(Object.fromEntries(Object.entries(read("building_info.json").buildings as Record<string, { inside?: string[] }>).map(([b, f]) => [b, f.inside])));
  return u;
}

test("clubs with a known room are found by short name, subject and the word club", () => {
  const u = real(), first = (q: string) => u.search(q).map(name)[0];
  for (const [q, club] of Object.entries({ csus: "Computer Science Undergraduate Society (CSUS)", pasa: "Physics and Astronomy Students' Association (PASA)", "psychology club": "Psychology Undergraduate Students' Association (PSYCHS)",
    "ess office": "Engineering Students' Society (ESS)", rocket: "Student Organization for Aerospace Research (SOAR)", cus: "Commerce Undergraduate Society (CUS) shop", "haskayne hut": "Commerce Undergraduate Society (CUS) shop", newspaper: "The Gauntlet", clubs: "Clubs East" })) assert.equal(first(q), club, q);
  const all = u.search("club").map(name); // the Student clubs topic pins these
  for (const c of ["Clubs East", "Clubs West", "Kinesiology Students' Society (KSS)", "Solar Car Team", "Chacmool (archaeology club)"]) assert.ok(all.includes(c), c);
});

test("what people type lists the place they mean first", () => {
  const u = real();
  u.add([place("loop", "Werklund Wellness Walk", "Walking and running loop", 5), place("loop", "Schulich Stroll", "Walking and running loop", 5),
    place("station", "University station", "Train station", 500), place("lot", "Lot 4", "Parking · Annual permit", 5), place("lot", "Lot 62", "Parking · Hourly", 230)]);
  for (const [q, first] of Object.entries({
    library: "TFDL", lib: "TFDL", libary: "TFDL", libraries: "TFDL", "where is the library": "TFDL", tfdl: "TFDL", "tfdl 3rd floor": "TFDL",
    "mac hall": "MSC", "macewan hall": "MH", math: "MS", law: "Bennett Jones Law Library", haskayne: "SH", nursing: "PF", "computer science": "ICT", "admin building": "AD",
    health: "Health and Wellness Clinic", clinic: "Health and Wellness Clinic", doctor: "Health and Wellness Clinic", wellness: "Health and Wellness Clinic",
    security: "Campus Security", registrar: "Enrolment Services", "career services": "Centre for Career and Personal Development",
    "lost and found": "Info Centre / Lost & Found", printing: "Campus Print Shop", daycare: "University Child Care Centre", bookstore: "UCalgary Bookstore",
    tims: "Tim Hortons", timmies: "Tim Hortons", timmys: "Tim Hortons", "a&w": "A&W", "a & w": "A&W", "a and w": "A&W", su: "Students' Union Office", "su office": "Students' Union Office", gsa: "ES", cpsc: "ICT",
    counselling: "Health and Wellness Clinic", pharmacist: "I.D.A. Varsity Pharmacy", advisor: "SB", "student id": "Campus Service Centre: Unicard, parking (International House)", "it help": "IT Support Centre",
    "info desk": "Info Centre / Lost & Found", "prayer room": "MSC", "campus tours": "HNSC", geology: "ES", shower: "Private shower rooms (KNA 107W, 108W)", mail: "Post box", textbooks: "UCalgary Bookstore",
    tdfl: "TFDL", kinseology: "KNA", "place to eat": "Good Earth Coffeehouse", "where can i eat late": "Good Earth Coffeehouse", hungry: "Good Earth Coffeehouse", ctrain: "University station", "visitor parking": "Lot 62", "hunter hub": "Hunter Hub",
  })) assert.equal(name(u.search(q)[0]), first, q);
  assert.equal(name(u.search("art").find((h) => (h as PoiRef).kind !== "art")!), "AB", "after the works of art themselves");
  for (const q of ["quiet study", "nap", "where can i nap"]) assert.match(name(u.search(q)[0]), /^Sensory-friendly room/, q);
  assert.equal((u.search("study")[0] as PoiRef).kind, "study", "study alone is not the quiet rooms");
  assert.deepEqual(u.search("math help"), [], "a building and a word that only goes with another name nothing");
  assert.deepEqual(u.search("charger").map(name), ["Gallagher Library"], "it lends them; not the changing tables");
  assert.match((u.search("shower")[0] as { sub: string }).sub, /^Members' showers · KNA/, "whose they are, before a narrow row cuts it off");
  assert.deepEqual(u.search("math").map(name).filter((n) => n === "MF"), [], "math is not Material Handling");
  assert.deepEqual(u.search("mac hall").map(name).filter((n) => n === "MF"), []);
  assert.deepEqual(u.search("a&w").map(name), ["A&W"], "and no other");
  assert.deepEqual(u.search("charging"), [], "the university says it has no EV charging; not the changing tables");
  assert.match((u.search("schulich")[0] as { id: string }).id, /^EN/, "the engineering blocks, not a jogging loop or a study room");
  assert.ok(u.search("food").slice(0, 5).every((h) => ["food", "cafe"].includes((h as PoiRef).kind)), "places to eat, not Food Lockers");
  for (const q of ["starbucks mac hall", "tim hortons mac hall"]) {
    const hits = u.search(q) as PoiRef[];
    assert.ok(hits.length && hits.every((h) => /^(MSC|MH)\//.test(h.floorId ?? "")), `${q}: the outlets in the two buildings people call that`);
  }
});

test("a place is found by its tip", () => {
  const u = real(), names = (q: string) => u.closest(q, true, true).map(name);
  for (const [q, n] of [["kettle", "Writing Symbols Lodge"], ["ukulele", "Music and Sound Makerspace"], ["nap pod", "Nap pods"], ["microwave engineering", "Microwave (Engineering lounge)"]]) assert.equal(names(q)[0], n, q);
  // shown all on the map, the places that are there only for a tip join the others and push none out
  for (const [q, n] of [["lounge", "Last Defence Lounge"], ["makerspace", "Lab NEXT (makerspace)"], ["books", "UCalgary Bookstore"], ["desks", "Treadmill desks (Taylor Family Digital Library)"]]) assert.ok(names(q).includes(n), q);
  assert.equal(names("schulich makerspace")[0], "Makerspace HQ");
  assert.ok(names("microwave").every((n) => n.startsWith("Microwave")), "every microwave, and nothing else");
});

test("closest: what matches the most words when nothing matches them all, by whole words; search itself never guesses", () => {
  const u = real();
  assert.deepEqual(u.search("quiet library food"), []);
  assert.ok(u.closest("quiet library food").length > 0);
  assert.equal(name(u.closest("library fireplace")[0]), "TFDL");
  assert.equal(name(u.closest("library nap pods")[0]), "Nap pods", "two of the words");
  assert.deepEqual(u.closest("hotel alma"), [], "not the Amazon Locker");
  assert.deepEqual(u.closest("library").map(name), u.search("library").map(name));
});

const asked = (needs: Needs, vectors: Vectors | null = null, unsaid: string[] = []) => needFinder({ needs, alike: {}, subjects: {}, unsaid }, vectors);
test("find lists what a query may be for apart from what it matches; guess, when it matches nothing, what is near a phrase, then what some words match", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), of = (r: Results) => [r.maybe.map(name), r.hits.map(name)];
  u.add([place("cafe", "Tim Hortons", "Café", 250), place("cafe", "Good Earth", "Café", 80), place("service", "Latte Art Club", "Student service", 10), place("service", "Food Bank", "Student service", 400),
    place("food", "Grill", "Food", 60), place("service", "Plan Office", "Student service", 20)]);
  assert.deepEqual(of(u.find("piano")), [[], ["Plan Office"]], "a typo");
  u.setNeeds(asked({ coffee: ["latte", "coffee break"], "Food Bank": ["free food", "cannot afford food"], "Latte Art Club": ["piano"], Nowhere: ["sauna"] }));
  assert.deepEqual(of(u.find("latte")), [["Good Earth", "Tim Hortons"], ["Latte Art Club"]]);
  assert.deepEqual(of(u.find("free food")), [["Food Bank"], ["Grill", "Good Earth", "Tim Hortons"]], "the guess once, though its name matches too");
  assert.deepEqual(of(u.find("coffee")), [[], ["Good Earth", "Tim Hortons"]], "what the words find is no guess");
  assert.deepEqual(of(u.find("piano")), [["Latte Art Club"], []], "a word some phrase has is no typo");
  assert.deepEqual([of(u.find("cant afford lunch")), of(u.guess("cant afford lunch"))], [[[], []], [["Food Bank"], []]]);
  assert.deepEqual([of(u.guess("grill fireplace")), of(u.guess("grill fireplace", false)), of(u.find("sauna"))], [[[], ["Grill"]], [[], []], [[], []]]);
  assert.deepEqual([of(u.guess("affrod food"))[0], of(u.guess("affrod food", true, false))[0]], [["Food Bank"], []], "a misspelled word, unless something else matches it as typed");
  assert.deepEqual([u.closest("latte").map(name), u.closest("latte", true, true).map(name), u.search("latte").map(name)], [["Good Earth", "Tim Hortons", "Latte Art Club"], ["Good Earth", "Tim Hortons"], ["Latte Art Club"]], "Show all on map pins the guess, a link takes none");
});

test("a guessed row says the phrase it was found by, where that helps", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  u.add([...["Tim Hortons", "Good Earth", "Bean Cart", "Brew Bar"].map((n, i) => place("cafe", n, "Café", 50 + i)), place("service", "Food Bank", "Student service", 400), place("service", "Care Desk", "Student service", 300)]);
  u.setNeeds(asked({ coffee: ["latte", "morning pick me up"], "Food Bank": ["free food", "no money"], "Good Earth": ["latte"], "Care Desk": ["want to die", "feeling low"], "earth sciences": ["rocks"] }, null, ["want to die"]));
  const why = (r: Results) => Object.fromEntries([...r.maybe, ...r.hits].map((h) => [name(h), r.why?.get(hitKey(h))]).filter(([, w]) => w));
  assert.deepEqual([why(u.find("free food")), why(u.guess("i have no money left")), why(u.find("rocks"))], [{ "Food Bank": "free food" }, { "Food Bank": "no money" }, { ES: "rocks" }]);
  assert.deepEqual([u.find("latte").maybe.length, why(u.find("latte"))], [4, {}], "not on every café, nor on the one a second need finds too");
  assert.deepEqual([u.find("want to die").maybe.map(name), why(u.find("want to die")), why(u.find("feeling low"))], [["Care Desk"], {}, { "Care Desk": "feeling low" }], "some are never shown");
  assert.deepEqual(why(u.find("food bank")), {}, "what the words match needs none");
});

test("a word for a kind of place is answered only by a phrase that says just that", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), of = (r: Results) => [r.maybe.map(name), r.hits.map(name)];
  u.add([place("cafe", "Good Earth", "Café", 80), place("gym", "Weight Hall", "Gym", 60), place("service", "Snack Desk", "Student service", 400)]);
  u.setNeeds(asked({ "Weight Hall": ["place to coffee"], "Snack Desk": ["eat"] }));
  assert.deepEqual(of(u.find("coffee")), [[], ["Good Earth"]]);
  assert.deepEqual(of(u.find("place to coffee"))[0], ["Weight Hall"]);
  assert.deepEqual(of(u.find("eat"))[0], ["Snack Desk"]);
});

test("what a query means finds a guess, which never pushes down what a word for a kind finds", () => {
  // cold hands and coffee on one axis, money on the other
  const on: Record<string, number[]> = { cold: [1, 0], hands: [1, 0], warm: [1, 0], latte: [1, 0], coffee: [1, 0], grill: [0.9, 0.4], money: [0, 1], broke: [0, 1], bean: [0.5, 0.5], cart: [0.5, 0.5], plan: [0, 1] };
  const vectors: Vectors = { find: (w) => (w in on ? Object.keys(on).indexOf(w) : undefined),
    of: (ws) => { const v = [0, 1].map((i) => ws.reduce((s, w) => s + (on[w]?.[i] ?? 0), 0)), size = Math.hypot(...v); return size ? new Float32Array(v.map((x) => x / size)) : null; } };
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), of = (r: Results) => [r.maybe.map(name), r.hits.map(name)];
  u.add([place("cafe", "Bean Cart", "Café", 80), place("service", "Food Bank", "Student service", 400), place("food", "Grill", "Food", 60), place("service", "Coldwater Planning", "Campus service", 20)]);
  u.setNeeds(asked({ coffee: ["warm latte"], "Food Bank": ["no money"] }, vectors));
  assert.deepEqual([of(u.find("hands")), of(u.guess("hands"))], [[[], []], [["Bean Cart"], []]]);
  assert.ok(u.guess("hands").fit! > 0.9);
  assert.deepEqual(of(u.guess("i am broke")), [["Food Bank"], []]);
  assert.deepEqual(of(u.find("coffee")), [[], ["Bean Cart"]], "the words find the same");
  assert.deepEqual(of(u.find("grill")), [[], ["Grill"]], "the words name it whole");
  assert.deepEqual(of(u.find("cold")), [["Bean Cart"], ["Coldwater Planning"]], "above what only starts with the word");
  assert.deepEqual(of(u.find("bean car")), [[], ["Bean Cart"]], "a word still being typed");
  assert.deepEqual(of(u.find("baen cart")), [[], ["Bean Cart"]], "a typo still finds its place");
  assert.deepEqual([u.closest("cold", true, true).map(name), u.closest("grill", true, true).map(name)], [["Bean Cart"], ["Grill"]], "the map pins what the card shows");
  assert.deepEqual(u.search("hands"), [], "a link takes no guess");
});

test("find reads near what off a query, and measures from there", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), sub = (h: Hit) => ("sub" in h ? h.sub : "");
  u.add([place("cafe", "Good Earth", "Café", 80), place("cafe", "Tim Hortons", "Café", 250), place("food", "Grill", "Food", 330), place("station", "University station", "Train station", 500)]);
  u.setNeeds(asked({ coffee: ["latte"] }));
  const near = u.find("coffee near mac hall");
  assert.deepEqual([near.hits.map(name), sub(near.hits[0]), near.asked], [["Tim Hortons", "Good Earth"], "Café · 50 m from MH", "near MacEwan Hall"]);
  assert.deepEqual([u.find("closest food to university station").hits.map(name)[0], u.find("latte beside macewan hall").maybe.map(name)[0]], ["Grill", "Tim Hortons"], "by a place, and for a guess");
  assert.deepEqual([u.guess("latte mac hall").maybe.map(name)[0], u.guess("latte mac hall").asked], ["Tim Hortons", "near MacEwan Hall"], "what a phrase leaves over names a building");
  assert.deepEqual([u.find("coffee near me").hits.map(name), u.find("coffee near me").asked], [["Good Earth", "Tim Hortons"], ""]);
  assert.deepEqual([u.find("coffee near nowhere").hits, u.guess("coffee near nowhere").hits.map(name)], [[], ["Good Earth", "Tim Hortons"]], "a place it does not know is a word like any other");
  assert.equal(name(u.find("what is near mac hall").hits[0]), "MH");
});

test("what is in or at a building is near it, when that is all the words after it say", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), of = (r: Results) => [r.asked, ...r.maybe.concat(r.hits).map(name)];
  u.add([place("cafe", "Good Earth", "Café", 80), place("cafe", "Tim Hortons", "Café", 250), place("gym", "Red Gym", "Gym", 290), place("service", "Person Desk", "Student service", 10)]);
  u.setNeeds(asked({ coffee: ["latte"], "Person Desk": ["help with essay"] }));
  assert.deepEqual(of(u.find("coffee in macewan hall")), ["near MacEwan Hall", "Tim Hortons", "Good Earth"]);
  assert.deepEqual(of(u.find("coffee at the gym")), ["near Red Gym", "Tim Hortons", "Good Earth"], "by a word for a kind of place");
  assert.deepEqual(of(u.guess("hot latte in macewan hall")), ["near MacEwan Hall", "Tim Hortons", "Good Earth"], "a guess too");
  assert.deepEqual(of(u.find("washroom in earth sciences")), ["", "ES 170"], "what matches as typed stays");
  for (const q of ["coffee in person", "coffee courses in earth sciences"]) assert.equal(u.guess(q).asked, "", q);
  assert.equal(u.guess("latte macew").asked, "", "a building is named by whole words");
});

test("find reads for how many off a query: the fewest seats that are enough first, those for a group before a classroom", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  u.setRooms({ "ES 162": { type: "CLAS", cap: 40 }, "MH 162": { type: "MEETING ROOM", cap: 8 } });
  u.add([place("study", "Breakout Room", "Study spot · 10 seats", 400), place("study", "Pod", "Study spot · 4 seats", 20), place("study", "Bench", "Study spot", 5), place("study", "Open Area", "Study spot · 60 seats", 10)]);
  const of = (q: string) => u.find(q).hits.map(name);
  assert.deepEqual([of("room for 6 people"), u.find("room for 6 people").asked], [["Breakout Room", "MH 162", "ES 162"], "with 6 seats or more"]);
  assert.deepEqual([of("study for 6"), of("study for 6 near earth sciences"), of("study for 100")], [["Breakout Room", "Open Area"], ["Open Area", "Breakout Room"], []]);
});

test("find lists what is open first when a query asks for it, and a café with only its building's hours as not known", () => {
  const was = ui.get(), row = (hours: string) => ({ hours: [{ place: "x", door: null, regular: `M-F ${hours}`, weekend: `Sat/Sun ${hours}` }] });
  const u = campusSearch(campus, () => ({ x: 0, z: 0 })), at = (iso: string) => ui.set({ leaveAt: +fromCampusIso(iso) });
  ui.set({ facts: { buildings: { ES: row("0800-1800"), MH: row("0800-2300") } } as never });
  u.add([{ ...place("study", "Early desk", "Study spot", 10), within: "ES" }, { ...place("study", "Late desk", "Study spot", 200), within: "MH" }, place("study", "Lawn", "Study spot", 50), { ...place("cafe", "Tims", "Café", 200), within: "MH" }, place("cafe", "Cart", "Café", 300)]);
  const of = (q: string) => u.find(q).hits.map(name);
  at("2026-12-14T12:00");
  assert.deepEqual([of("study"), of("study open now"), of("study open late")], [["Early desk", "Lawn", "Late desk"], ["Early desk", "Late desk", "Lawn"], ["Late desk", "Lawn", "Early desk"]]);
  assert.deepEqual([u.find("study open now").asked, u.find("study open late").asked, of("coffee open now"), of("whats open now")], ["open ones first", "open at 21:00 first", ["Tims", "Cart"], ["Tims", "Cart"]]);
  at("2026-12-14T21:30");
  assert.deepEqual([of("study open late"), u.find("study open late").asked], [["Late desk", "Lawn", "Early desk"], "open ones first"], "later than that, now");
  // 22:00 is still to come today, 09:00 is tomorrow's
  assert.deepEqual([of("study at 10pm"), u.find("study at 10pm").asked, of("study at 9am"), u.find("study all night").asked], [["Late desk", "Lawn", "Early desk"], "open at 22:00 first", ["Early desk", "Late desk", "Lawn"], "open at 03:00 first"]);
  ui.set(was);
});

test("every need of data/needs_manual.json is a search that finds its thing", () => {
  // the plans' rooms and elevators, and the map's own points, are baked: one of each, made up
  const wc = (room: string) => [room, 0, 0, room, 1], u = real({ MSC: [{ id: "MSC/F04", level: "04", y: 0, rooms: [wc("487W")], lifts: [[0, 0, 0]] }], MH: [{ id: "MH/F02", level: "02", y: 0, rooms: [wc("206W"), ["1", 0, 0, "a"], ["2", 0, 0, "b"], ["3", 0, 0, "c"]] }] });
  u.setAmenities(read("amenities.json"));
  u.setOsm(read("osm_facts.json"));
  u.setRooms({ "MH 1": { type: "Computer lab" }, "MH 2": { type: "LCTR" }, "MH 3": { type: "Music studio" } });
  u.setSpots([{ id: "p", name: "Help phone, Earth Sciences", kind: "helpPhone", building: "ES" }, { id: "a", name: "AED, Earth Sciences", kind: "aed", building: "ES" }] as unknown as Parameters<typeof u.setSpots>[0]);
  u.add([place("station", "University station", "Train station", 500), place("lot", "Lot 4", "Parking", 5), place("lot", "Passenger Pickup/Drop-off Lot", "Parking", 9), place("stop", "Craigie Hall", "Bus stop 5408", 5), place("residence", "Rundle Hall", "Residence", 5), place("art", "Bear", "Public art", 5), place("printer", "Printer (ES 254)", "Student printer", 5)]);
  /** What the first hit says when it is not the key's own words. */
  const says: Record<string, RegExp> = { "University of Calgary Bookstore": /UCalgary Bookstore/, "Student Wellness Services": /Health and Wellness Clinic/, coffee: /Café/, food: /Food|Café/, pub: /Den|Lounge/, microwave: /Microwaves/, printers: /Printer \(/, "changing table": /MSC 487W/, "accessible washroom": /MSC 487W/, tampons: /MH 206W/, workshop: /clubs and teams workspace/, GSA: /Graduate Student Association/ };
  assert.deepEqual(Object.keys(read("needs_manual.json").needs as Needs).flatMap((key) => {
    const [h] = u.search(key, false, true), row = h && `${"name" in h ? h.name : name(h)} ${"sub" in h ? h.sub : ""} ${"note" in h ? h.note : ""}`;
    return h && (says[key]?.test(row) ?? words(key).every((w) => words(row).includes(w))) ? [] : [`${key}: ${row}`];
  }), []);
});

test("a floor beside other words keeps that floor's rooms", () => {
  const c = { buildings: () => [{ ...building("ES", "Earth Sciences", 100), floors: [
    { id: "ES/FB1", level: "B1", rooms: [["12", 0, 0, "a", 1]] }, { id: "ES/F03", level: "03", rooms: [["310", 0, 0, "b"], ["311W", 0, 0, "c", 1]] }] }],
  current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, u = campusSearch(c, () => ({ x: 0, z: 0 }));
  for (const q of ["es 3rd floor", "es floor 3", "third floor es", "level 03 es"]) assert.deepEqual(u.search(q).map(name), ["ES", "ES 310", "ES 311W"], q);
  assert.deepEqual(u.search("washroom es basement").map(name), ["ES 12"]);
});

test("a room is found by what it is, once its facts are in, and says so", () => {
  s.setRooms({ "ES 162": { type: "LCTR", cap: 166 } });
  for (const q of ["lecture theatre", "lecture hall", "lecture hall es"]) assert.deepEqual(names(q), ["ES 162"], q);
  assert.ok(!names("hall").includes("ES 162"), "hall alone is not a lecture hall");
  assert.equal((s.search("es 162")[0] as { note?: string }).note, "Lecture theatre · 166 seats · 100 m");
  s.setRooms({});
});

test("a building's whole code is that building, not one its letters start", () => {
  const b = (id: string, name: string, x: number) => building(id, name, x, [["160", x, 0, `${id}1`], ["162W", x, 0, `${id}2`, 1]]);
  const u = campusSearch({ buildings: () => [b("MS", "Mathematical Sciences", 200), b("MSC", "MacEwan Student Centre", 10), b("ENG", "Engineering Block G", 5), b("ENA", "Engineering Block A", 300)], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  const found = (q: string) => u.search(q).map(name);
  assert.deepEqual(found("ms 160"), ["MS 160"]);
  assert.deepEqual(found("ms floor 1"), ["MS", "MS 160", "MS 162W"]);
  assert.deepEqual(found("washroom ms 1st floor"), ["MS 162W"]);
  assert.equal(found("eng a 160")[0], "ENA 160", "eng a is Engineering Block A");
  u.setInside({ ENG: ["Msc storage and processing building", "McCaig Institute"], ENA: ["Hotchkiss Brain Institute, main office"] });
  assert.equal(found("ms building")[0], "MS", "not the unit with the word building in its name");
  assert.deepEqual([found("hbi"), found("mccaig")], [["ENA"], ["ENG"]], "a unit by its initials, and a name with a capital in it");
});

test("a theatre on two floors says which way in each row is; an elevator is listed once, on the floor asked for", () => {
  const floor = (n: string, y: number, rooms: unknown[], lifts: unknown[]) => ({ id: `ST/F${n}`, level: n, y, rooms, lifts });
  const c = { buildings: () => [{ id: "ST", name: "Science Theatres", entry: { center: [0, 0] }, floors: [floor("B1", -4, [["148", 5, 0, "a"]], [[1, 0, 0]]), floor("01", 0, [["148", 1, 0, "b"]], [[1, 0, 0], [50, 0, 1]])] }],
    current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, u = campusSearch(c, () => ({ x: 0, z: 0 }));
  u.setRooms({ "ST 148": { type: "LCTR", cap: 413 } });
  assert.deepEqual(u.search("st 148").map((h) => (h as { note?: string }).note), ["Upper level · Lecture theatre · 413 seats · 1 m", "Lower level · Lecture theatre · 413 seats · 5 m"]);
  const at = (q: string) => u.search(q).map((h) => `${(h as PoiRef).name}: ${(h as PoiRef).sub}`);
  assert.deepEqual(at("elevator"), ["Elevator (ST floor 01): Runs between floors B1 and 01 · 1 m", "Elevator (ST floor 01): Elevator · 50 m"]);
  const [low] = u.search("lift st basement") as PoiRef[];
  assert.equal(low.name, "Elevator (ST floor B1)");
  assert.equal((findRecent({ name: low.name, key: hitKey(low) }, u.search) as PoiRef | undefined)?.floorId, "ST/FB1", "a recent elevator is found again on its floor");
});

test("a floor or a room type beside a building's code lists that building's, and no other's", () => {
  const b = (id: string, name: string, x: number) => ({ id, name, entry: { center: [x, 0] }, floors: ["02", "03"].map((l) => ({ id: `${id}/F${l}`, level: l, y: 0, rooms: [[`${+l}10`, x, 0, `${id}${l}`], [`${+l}11W`, x, 0, `${id}${l}w`, 1]] })) });
  const c = { buildings: () => [b("MS", "Mathematical Sciences", 200), b("MSC", "MacEwan Student Centre", 10), b("TFDL", "Taylor Family Digital Library", 50), b("HDL", "Taylor Family High Density Library", 9000)],
    current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, u = campusSearch(c, () => ({ x: 0, z: 0 }));
  u.setRooms({ "MS 210": { type: "CLAS", cap: 34 }, "MSC 210": { type: "CLAS", cap: 20 } });
  u.add([{ ...place("food", "A&W", "Food · MSC floor 02", 10), floorId: "MSC/F02" }]);
  const found = (q: string) => u.search(q).map(name);
  for (const q of ["ms floor 2", "ms level 2"]) assert.deepEqual(found(q), ["MS", "MS 210", "MS 211W"], q);
  for (const q of ["tfdl floor 3", "tfdl 3rd floor"]) assert.deepEqual(found(q), ["TFDL", "TFDL 310", "TFDL 311W"], q);
  assert.deepEqual(found("washroom tfdl 3rd floor"), ["TFDL 311W"]);
  assert.deepEqual(found("classroom ms"), ["MS 210"]);
});

test("SS 018 finds the room our plan numbers 18", () => {
  const u = campusSearch({ buildings: () => [building("SS", "Social Sciences", 0, [["18", 0, 0, "a"], ["180", 0, 0, "b"]])], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  assert.deepEqual(u.search("ss 018").map(name), ["SS 18"]);
});

test("a building's name lists a few of its rooms, not all of them", () => {
  const rooms = Array.from({ length: 60 }, (_, i): [string, number, number, string] => [`${100 + i}`, i, 0, `n${i}`]);
  const u = campusSearch({ buildings: () => [building("SH", "Scurfield Hall", 0, rooms)], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  assert.ok(u.search("scurfield").length < 20);
  assert.equal(u.search("scurfield 1").length, 50);
});

test("no two rows share a key: React would leave one on the list for every later search", () => {
  const u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  const phone = (id: string, where: string) => ({ id, name: "Help phone, Earth Sciences", kind: "helpPhone", building: "ES", where });
  u.setSpots([phone("p1", "North door"), phone("p2", "South door")] as unknown as Parameters<typeof u.setSpots>[0]);
  u.add([place("stop", "Twin", "Bus stop 1", 5), place("stop", "Twin", "Bus stop 2", 5.2)]);
  for (const q of ["help phone", "twin", "es"]) { const ks = u.search(q).map(hitKey); assert.equal(new Set(ks).size, ks.length, q); }
  assert.equal(u.search("help phone").length, 2, "both phones list");
});

test("the event centre's rooms are found by what people call them, and none is a theatre", () => {
  const u = real({}, JSON.parse(readFileSync(new URL("places.json", DATA), "utf8")));
  for (const [q, first] of Object.entries({ cassio: "Cassio A & B", "cassio b": "Cassio B", "that empty space": "That Empty Space", TES: "That Empty Space", "mac hall ballroom": "MacEwan Ballroom", ballroom: "MacEwan Ballroom",
    "south courtyard": "South Courtyard", "SAR lounge": "SAR Lounge", "council chambers": "Council Chambers", "the den": "The Den", den: "The Den", "black lounge": "The Black Lounge", "macewan hall": "MH", "mac hall": "MSC" })) assert.equal(name(u.search(q)[0]), first, q);
  const cassio = u.search("cassio")[0] as PoiRef;
  assert.deepEqual([cassio.floorId, cassio.room, cassio.holds?.seats.reception], ["MH/F02", "228", 130]);
  assert.deepEqual(u.search("theatre").filter((h) => "holds" in h), []);
  assert.ok(u.search("event room").slice(0, 20).every((h) => "holds" in h));
});

test("nearly every place of data/places.json, as it is now, is found by its own name", () => {
  const { places } = JSON.parse(readFileSync(new URL("places.json", DATA), "utf8")) as Places, u = campusSearch(campus, () => ({ x: 0, z: 0 }));
  u.add(places.map(placeRef));
  const names = [...new Set(places.map((p) => p.name))], lost = names.filter((n) => !u.search(n).some((h) => name(h) === n));
  assert.ok(lost.length < names.length * 0.05, `${lost.length} of ${names.length}: ${lost.slice(0, 9).join(", ")}`);
});

test("the names other sources give a building or a place find it: the score kept in docs/research/guesses.md", () => {
  const all: { id: string; ids: string[]; names: string[] }[] = read("campus.json").buildings;
  const u = campusSearch({ buildings: () => all.map((b) => building(b.id, b.names[0] ?? b.id, 0)), current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  const listed = (read("places.json") as Places).places;
  u.add(listed.map(placeRef));
  const codes = new Map(all.flatMap((b) => b.ids.map((i) => [i, b.id])));
  const buildings: [string, string][] = [
    ...read("records/assembly_points.json").rows.map((r: { building: string; code: string }) => [r.building, codes.get(r.code)]),
    ...read("facilities.json").features.filter((f: { matchedBy: string }) => f.matchedBy === "BLD_ID").map((f: { b: string; attributes: { BuildingName: string } }) => [f.attributes.BuildingName, f.b]),
  ];
  // OpenStreetMap's name for a place, which is not yet in the index here
  const places = Object.entries(read("osm_facts.json").places as Record<string, { tags: { name?: string } }>).flatMap(([id, f]): [string, string][] => {
    const p = listed.find((x) => x.id === id);
    return p && f.tags.name && p.source !== "OpenStreetMap points" ? [[f.tags.name, p.name]] : [];
  });
  const found = (rows: [string, string][], within: number) => rows.filter(([q, want]) => want && (u.search(q).length ? u.search(q) : u.closest(q)).slice(0, within).map(name).includes(want)).length / rows.filter((r) => r[1]).length;
  // not first: Materials Handling, to which the source gives MacEwan Hall's code; MacEwan Hall twice, tied with MSC's "Mac Hall"; Child Care Centre
  assert.ok(found(buildings, 1) >= 0.96, `building first: ${found(buildings, 1)}`);
  assert.ok(found(places, 3) >= 0.92, `place in the first three: ${found(places, 3)}`);
});

test("what blind testers typed finds what they had in mind: search.fixture.json, scored in docs/research/guesses.md", () => {
  const raw = gunzipSync(readFileSync(new URL("word_vectors.bin", DATA))), was = ui.get();
  const u = real(), says = (h: Hit) => `${"id" in h ? h.name : spotName(h)}  (${("sub" in h && h.sub) || ("note" in h && h.note) || ""})`;
  u.setAmenities(read("amenities.json"));
  u.setNeeds(needFinder(read("needs_manual.json") as Phrases, readVectors(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer)));
  ui.set({ leaveAt: +fromCampusIso("2026-12-14T12:00") });
  const { asked } = JSON.parse(readFileSync(new URL("search.fixture.json", import.meta.url), "utf8")) as { asked: Record<string, [q: string, want: string][]> };
  const at = Object.values(asked).flat().map(([q, want]) => {
    const found = u.find(q), { maybe, hits } = found.maybe.length || found.hits.length ? found : u.guess(q);
    return [...maybe, ...hits].findIndex((h) => new RegExp(want).test(says(h)));
  }), share = (rows: number) => at.filter((i) => i >= 0 && i < rows).length / at.length;
  ui.set(was);
  // the whole card has the right row first for 87%: courses, clubs and dates are lists of their own, and washrooms, stops and parking come from the bake
  assert.ok(share(1) >= 0.78, `first row: ${share(1)}`);
  assert.ok(share(7) >= 0.84, `first seven: ${share(7)}`);
});

test("the Students' Union's lockers are found by the word, by how people ask for one and by building", () => {
  const { places } = JSON.parse(readFileSync(new URL("places.json", DATA), "utf8")) as Places, u = real(), banks = places.filter((p) => p.kind === "locker").map((p) => p.name).sort();
  u.add(places.filter((p) => p.kind === "locker").map(placeRef)); // the frozen data of real() is older than they are
  const found = (q: string) => u.search(q, true, true).map(name); // as Show all on map lists them
  assert.ok(banks.length >= 12);
  for (const q of ["lockers", "locker", "rent a locker"]) assert.deepEqual(found(q).filter((n) => n.startsWith("Lockers (")).sort(), banks, q);
  assert.deepEqual(found("lockers").slice(0, banks.length).sort(), banks, "the topic: every bank before anything else named so");
  for (const q of ["locker in science theatres", "lockers st"]) { const st = banks.filter((n) => n.includes("Science Theatres")); assert.deepEqual(found(q).slice(0, st.length).sort(), st, q); }
  u.setNeeds(needFinder(read("needs_manual.json") as Phrases, null));
  for (const q of ["my bag is too heavy", "somewhere to leave my bag", "store my stuff"]) assert.ok(u.find(q).maybe.slice(0, 3).some((h) => name(h).startsWith("Lockers (")), `${q}: ${u.find(q).maybe.map(name).join(", ")}`);
});

test("what the Students' Union does for students is found by name and by need", () => {
  const u = real(), firsts = (q: string) => { const f = u.find(q), { maybe, hits } = f.maybe.length || f.hits.length ? f : u.guess(q); return [...maybe, ...hits].slice(0, 3).map(name); };
  u.setNeeds(needFinder(read("needs_manual.json") as Phrases, null));
  for (const [q, want] of [["food bank", "Campus Food Bank"], ["i can't afford food", "Campus Food Bank"], ["broke this month", "Campus Food Bank"], ["good food box", "Good Food Box"], ["peer support", "Student Support Program"],
    ["tutor registry", "Students' Union Office"], ["find a tutor", "Students' Union Office"], ["apartment near campus", "Students' Union Office"], ["someone to talk to", "Health and Wellness Clinic"]])
    assert.ok(firsts(q).includes(want), `${q}: ${firsts(q).join(", ")}`);
});

test("the student printers are found by the word, by what people do there and by building", () => {
  const { places } = JSON.parse(readFileSync(new URL("places.json", DATA), "utf8")) as Places, u = real(), printers = places.filter((p) => p.kind === "printer").map((p) => p.name).sort();
  u.add(places.filter((p) => p.kind === "printer").map(placeRef)); // the frozen data of real() is older than they are
  const found = (q: string) => u.search(q, true, true).map(name);
  assert.ok(printers.length >= 9);
  for (const q of ["printer", "printers", "photocopier"]) assert.deepEqual(found(q).slice(0, printers.length).sort(), printers, q);
  for (const q of ["print", "printing"]) assert.deepEqual(found(q).slice(0, printers.length + 1).sort(), ["Campus Print Shop", ...printers], `${q}: the shop is one of them, the nearest first`);
  assert.equal(found("print shop")[0], "Campus Print Shop");
  assert.ok(!found("3d printer").slice(0, 3).some((n) => n.startsWith("Printer")), found("3d printer").slice(0, 3).join(", "));
  u.setNeeds(needFinder(read("needs_manual.json") as Phrases, null));
  for (const q of ["print my essay", "photo copy"]) assert.ok(u.find(q).maybe.slice(0, 3).some((h) => name(h).startsWith("Printer")), `${q}: ${u.find(q).maybe.map(name).join(", ")}`);
  for (const q of ["printer in earth sciences", "printer es"]) assert.deepEqual(found(q).slice(0, 3).sort(), ["Printer (ES 254)", "Printer (ES 411)", "Printer (ES 924)"], q);
});
