import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import type { CampusScene } from "../campus/scene";
import { campusSearch } from "../search.ts";
import type { Actions } from "../ui/actions.ts";
import { bind, spotName, ui, type PoiRef, type RoomRef, type Spot } from "../ui/store.ts";
import { reach } from "../route/reach/live.ts";
import { camHash, camOffset, findFloor, findQuery, findRoute, placeQuery, reachQuery, readCam, readMin, readOff, readRoute, routeQuery, viewLink, viewOf } from "./link.ts";
import { findPlace } from "./placeText.ts";

test("#cam reads 3 to 5 numbers, pitch and bearing defaulting to a look()'s; junk gives none", () => {
  assert.deepEqual(readCam("#cam=10,-20,300,60,90"), { x: 10, z: -20, dist: 300, pitch: 60, bearing: 90 });
  assert.deepEqual(readCam("#cam=1,2,50"), { x: 1, z: 2, dist: 50, pitch: 52, bearing: 0 });
  assert.equal(readCam(""), null);
  assert.equal(readCam("#cam=1,2"), null);
  assert.equal(readCam("#cam=1,x,50"), null);
  assert.equal(readCam("#cam=1,2,0"), null);
});

test("bearing 0 looks north (camera to the south, +z), 90 looks east; viewOf inverts camOffset", () => {
  const [x, , z] = camOffset({ x: 0, z: 0, dist: 100, pitch: 0, bearing: 0 });
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(z - 100) < 1e-9);
  const [ex] = camOffset({ x: 0, z: 0, dist: 100, pitch: 0, bearing: 90 });
  assert.ok(Math.abs(ex + 100) < 1e-9);
  const v = { x: 12.5, z: -40, dist: 250, pitch: 35, bearing: 300 };
  const [dx, dy, dz] = camOffset(v);
  assert.deepEqual(viewOf({ x: 12.5, z: -40 }, { x: 12.5 + dx, y: 7 + dy, z: -40 + dz }, 7), v);
  assert.equal(camHash(v), "#cam=12.5,-40,250,35,300");
});

test("a reload by the app itself comes back to the view it had, once", () => {
  Object.assign(globalThis, { location: { search: "", hash: "" }, addEventListener() {}, history: { state: { layers: 0 }, replaceState(s: { layers: number }) { this.state = s; } } });
  const at = () => {
    const camera = { position: new Vector3(0, 900, 1) }, controls = { target: new Vector3(), update() {} };
    return viewLink({ camera, controls, y: () => 7, go() {}, redraw() {}, openMap() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
  };
  const cam = "#cam=12.5,-40,250,35,300", start = at().camNow(), back = at();
  history.replaceState({ layers: 0, cam }, "");
  back.camBack();
  assert.deepEqual([back.camNow(), history.state], [cam, { layers: 0 }]);
  const byHand = at();
  byHand.camBack();
  assert.equal(byHand.camNow(), start);
});

test("?off names kinds or whole groups; unknown names are listed", () => {
  const groups = { layers: ["ground", "shells"], labels: ["room", "stop"], models: ["trees"] };
  const r = readOff("?quality=low&off=shells, labels,nope", groups);
  assert.deepEqual(r.off, { layers: ["shells"], labels: ["room", "stop"], models: [] });
  assert.deepEqual(r.unknown, ["nope"]);
  assert.deepEqual(readOff("?dev", groups).off, { layers: [], labels: [], models: [] });
});

test("?floor finds a floor by id, its end or level, numbers loosely", () => {
  const fs = [{ id: "MS/F01", level: "01" }, { id: "MS/F02", level: "02" }, { id: "ST/B1", level: "B1" }];
  assert.equal(findFloor(fs, "2")?.id, "MS/F02");
  assert.equal(findFloor(fs, "f01")?.id, "MS/F01");
  assert.equal(findFloor(fs, "MS/F02")?.id, "MS/F02");
  assert.equal(findFloor(fs, "b1")?.id, "ST/B1");
  assert.equal(findFloor(fs, "7"), undefined);
  assert.equal(findFloor(fs, "x"), undefined);
});

// a campus of two buildings with a room 162 each, and map places, for search to find a link's places in
const building = (id: string, name: string, x: number) => ({ id, name, entry: { center: [x, 0] }, floors: [{ id: `${id}/F01`, level: "01", rooms: [["162", x, 0, "n"]] }] });
const campus = { buildings: () => [building("ES", "Earth Sciences", 100), building("MH", "MacEwan Hall", 200)],
  current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene;
const s = campusSearch(campus, () => ({ x: 0, z: 0 }));
ui.set({ buildings: [...campus.buildings()] as never });
const art: PoiRef = { kind: "art", name: "L-Straddle", sub: "Public art", x: 30, z: 0 };
s.add([art, { kind: "stop", name: "Bus Terminal", sub: "Bus stop 5408", x: 700, z: 0 }]);
const room = (b: string, bName: string): RoomRef => ({ b, bName, f: `${b}/F01`, level: "01", room: "162" });
const es = room("ES", "Earth Sciences"), mh = room("MH", "MacEwan Hall");
const trip = (from: Spot, stops: Spot[], loop = false) => ({ from, stops, to: stops[stops.length - 1], loop });
/** What opening the link finds: start and stops by name and place. */
const reopen = (query: string) => {
  const r = findRoute(readRoute(query)!, s.search);
  if ("miss" in r) return r;
  const at = (h: (typeof r.to)[number]) => ("id" in h ? h.id : "kind" in h ? `${h.name} @${h.x},${h.z}` : spotName(h));
  return { from: at(r.from), to: r.to.map(at) };
};

test("a room-to-room route link names both rooms as search text and opens the same rooms", () => {
  const q = routeQuery(trip(es, [mh]));
  assert.equal(q, "?from=ES+162&to=MH+162");
  assert.deepEqual(readRoute(q), { from: "ES 162", to: ["MH 162"], loop: false });
  assert.deepEqual(findRoute(readRoute(q)!, s.search), { from: es, to: [mh] });
});

test("a room-to-map-place route link opens the same place", () => {
  const q = routeQuery(trip(es, [art]));
  assert.equal(q, "?from=ES+162&to=L-Straddle+%4030%2C0");
  assert.deepEqual(reopen(q), { from: "ES 162", to: ["L-Straddle @30,0"] });
  assert.deepEqual(reopen(routeQuery(trip(art, [es]))), { from: "L-Straddle @30,0", to: ["ES 162"] });
});

test("stops in visiting order and a round trip come back; a hand-typed link reads too", () => {
  const q = routeQuery(trip(es, [art, mh], true));
  assert.equal(q, "?from=ES+162&to=L-Straddle+%4030%2C0&to=MH+162&loop");
  assert.deepEqual(readRoute(q), { from: "ES 162", to: ["L-Straddle @30,0", "MH 162"], loop: true });
  assert.deepEqual(readRoute("?dev&from=ES%20162&to= MH 162 "), { from: "ES 162", to: ["MH 162"], loop: false });
  assert.equal(readRoute(`?from=a${"&to=b".repeat(20)}`)!.to.length, 8, "more stops than a route takes: their best order would freeze the page");
  assert.equal(readRoute("?from=ES 162"), null, "no end, no route");
  assert.equal(readRoute("?to=ES 162&to="), null, "no start, no route");
});

test("a route link opens the very places shared, not others of their names, on their floor; one from before that opens the first", () => {
  const cafe = (x: number, floorId: string): PoiRef => ({ kind: "cafe", name: "Tim Hortons", sub: "Café", x, z: 0, floorId });
  const near = cafe(110, "ES/F01"), far = cafe(210, "MH/F01"), up = cafe(210, "MH/F02"), all = campusSearch(campus, () => ({ x: 0, z: 0 }));
  all.add([near, far, up]);
  const open = (query: string) => { // search adds the distance to a place's line, so by spot and floor
    const r = findRoute(readRoute(query)!, all.search);
    return "miss" in r ? r : [r.from, ...r.to].map((h) => ("x" in h ? `${h.x} ${h.floorId}` : h));
  };
  for (const [from, to] of [[near, far], [far, near], [up, far], [far, up]])
    assert.deepEqual(open(routeQuery(trip(from, [to]))), [`${from.x} ${from.floorId}`, `${to.x} ${to.floorId}`]);
  assert.deepEqual(open("?from=Tim Hortons&to=MH 162"), ["110 ES/F01", mh]);
});

test("a stop met at a door, as only its building is known, opens at that door", () => {
  const all = campusSearch(campus, () => ({ x: 0, z: 0 })), door: PoiRef = { kind: "entrance", name: "Good Earth", sub: "Way in", x: 230, z: 9, floorId: "MH/F01" };
  all.add([{ kind: "cafe", name: "Good Earth", sub: "Café", x: 110, z: 0, floorId: "ES/F01" }, { kind: "cafe", name: "Good Earth", sub: "Café", x: 200, z: 0, within: "MH" }]);
  assert.deepEqual(findRoute(readRoute(routeQuery(trip(es, [door])))!, all.search), { from: es, to: [door] });
  const alone = findPlace(new URLSearchParams(placeQuery(door)).get("place")!, all.search);
  assert.ok(alone && "kind" in alone && alone.kind === "cafe" && alone.within === "MH", "shared alone it is the café, not a bare door");
});

test("a car park's link opens the car park, not the help phone that rounds nearer", () => {
  const all = campusSearch(campus, () => ({ x: 0, z: 0 }));
  all.add([{ kind: "emergency", name: "Help phone, Lot 32", sub: "Help phone", x: 100.35, z: 0 }, { kind: "lot", name: "Lot 32", sub: "Parking", x: 100.41, z: 0 }]);
  const hit = findPlace("Lot 32 @100,0", all.search);
  assert.equal(hit && "name" in hit && hit.name, "Lot 32");
});

test("a link never carries the user's location: a route from it shares its destination alone", () => {
  const here: PoiRef = { kind: "here", name: "Your location", sub: "GPS", x: 1, z: 2 };
  assert.equal(routeQuery(trip(here, [art, mh])), "?place=MH+162");
  assert.equal(placeQuery(here), "");
  assert.equal(placeQuery(art), "?place=L-Straddle+%4030%2C0");
  assert.equal(placeQuery({ kind: "entrance", name: "Earth Sciences", sub: "Way in", x: 100, z: 0, floorId: "ES/F01" }), "?place=Earth+Sciences", "a building's door shares the building");
});

test("a place no longer found is named; either end may be a building", () => {
  assert.deepEqual(reopen("?from=ES 162&to=ZZ 999"), { miss: "ZZ 999" });
  assert.deepEqual(reopen("?from=ZZ 999&to=ES 162"), { miss: "ZZ 999" });
  assert.deepEqual(reopen("?from=Earth Sciences&to=MH 162"), { from: "ES", to: ["MH 162"] });
  assert.deepEqual(reopen("?from=es&to=MacEwan Hall"), { from: "ES", to: ["MH"] });
  const door: PoiRef = { kind: "entrance", name: "Earth Sciences", sub: "Way in", x: 100, z: 0, floorId: "ES/F01" };
  assert.deepEqual(reopen(routeQuery(trip(door, [mh]))), { from: "ES", to: ["MH 162"] }, "a route from a building's door shares the building");
});

test("a link's buildings are routed by the ends found for them; a building with no way in is the miss", async () => {
  const door = (b: string): PoiRef => ({ kind: "entrance", name: b, sub: "Way in", x: 0, z: 0, floorId: `${b}/F01` });
  const open = async (query: string, ends: unknown) => {
    const asked: unknown[] = [];
    Object.assign(globalThis, { location: { search: query, hash: "" }, addEventListener() {} });
    bind({ search: s.search, ends: async () => ends, route: async (...a: unknown[]) => void asked.push(a), tour: async (...a: unknown[]) => void asked.push(a) } as unknown as Actions);
    const link = viewLink({ go() {}, redraw() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
    ui.set({ linkMiss: "" });
    await link.open(Promise.resolve());
    await link.first;
    return asked;
  };
  assert.deepEqual(await open("?from=ES&to=MH 162", { from: door("ES"), stops: [mh] }), [[door("ES"), mh]]);
  assert.deepEqual(await open("?from=ES&to=MH&loop", { from: door("ES"), stops: [door("MH")] }), [[door("ES"), [door("MH")], true, true]]);
  assert.deepEqual(await open("?from=ES&to=MH 162", { miss: 0 }), []);
  assert.equal(ui.get().linkMiss, "ES");
});

test("a link's place is picked once, when every search source is in: not on what the first files alone find", async () => {
  Object.assign(globalThis, { location: { search: "?place=L-Straddle", hash: "" }, addEventListener() {} });
  let hits: Spot[] = [es]; // what a part of the index finds: the typo pass lists something for most text
  const picked: string[] = [];
  bind({ search: () => hits, pickRoom: (p: Spot) => picked.push(spotName(p)) } as unknown as Actions);
  const link = viewLink({ go() {}, redraw() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
  assert.deepEqual([link.whole, link.linked], [false, true], "its loading screen waits for the place, not for the whole campus");
  let found!: () => void;
  const sources = new Promise<void>((done) => (found = done));
  const opened = link.open(sources);
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(picked, [], "nothing is picked while a source is still out");
  hits = [art];
  found();
  await opened;
  await link.apply(sources);
  assert.deepEqual(picked, ["L-Straddle"], "apply() does not pick again: the user may have moved on");
});

test("a route link whose search sources or route never come lets the map load after 15 s", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  Object.assign(globalThis, { location: { search: "?from=ES 162&to=ES 162", hash: "" }, addEventListener() {} });
  bind({ search: () => [es] } as unknown as Actions);
  const link = viewLink({ go() {}, redraw() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
  void link.open(new Promise(() => {}));
  let held = true;
  void link.first.then(() => (held = false));
  t.mock.timers.tick(14_999);
  await Promise.resolve();
  assert.equal(held, true);
  t.mock.timers.tick(1);
  await link.first;
});

test("a route link holds the map and the models back until its route is found, a link without a route holds nothing", async () => {
  const link = (search: string) => {
    Object.assign(globalThis, { location: { search, hash: "" }, addEventListener() {} });
    return viewLink({ go() {}, redraw() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
  };
  const state = (p: Promise<unknown>) => Promise.race([p.then(() => "in"), new Promise((r) => setTimeout(r, 5, "held"))]);
  let routeFound!: () => void;
  const ends = async (from: Spot, stops: Spot[]) => ({ from, stops }); // rooms and places are their own ends
  bind({ search: () => [es], ends, route: () => new Promise<void>((done) => (routeFound = done)) } as unknown as Actions);
  const route = link("?from=ES 162&to=ES 162");
  await route.open(Promise.resolve());
  assert.equal(await state(route.first), "held", "the route is asked for, not found yet");
  routeFound();
  assert.equal(await state(route.first), "in");
  bind({ search: () => [] } as unknown as Actions);
  const miss = link("?from=ES 162&to=nowhere");
  await miss.open(Promise.resolve());
  assert.equal(await state(miss.first), "in", "a route that finds no place holds nothing");
  bind({ search: () => [es], ends, route: () => Promise.reject(new Error("no graph")) } as unknown as Actions);
  const failed = link("?from=ES 162&to=ES 162");
  await failed.open(Promise.resolve());
  assert.equal(await state(failed.first), "in", "a route that fails holds nothing");
  bind({ search: () => { throw new Error("search broke"); } } as unknown as Actions);
  const broke = link("?from=ES 162&to=ES 162");
  await broke.open(Promise.resolve());
  assert.equal(await state(broke.first), "in", "nor does a link that throws while it opens");
  await assert.rejects(broke.apply(Promise.resolve()), "the error still reaches main.ts");
  let walked!: (w: unknown) => void;
  bind({ search: (t: string) => (t === "MH" ? [{ id: "MH", name: "MacEwan Hall" }] : [es]), ends: () => new Promise((done) => (walked = done)) } as unknown as Actions);
  const hall = link("?from=ES 162&to=MH");
  assert.equal(await state(hall.open(Promise.resolve())), "in", "a stop that is a building: the loading screen does not wait for the walk to it");
  assert.equal(await state(hall.first), "held");
  walked({ miss: 1 });
  assert.equal(await state(hall.first), "in", "no way to the building: a miss");
  assert.equal(await state(link("?place=ES 162").first), "in");
  assert.equal(await state(link("?off=trees&from=ES 162&to=ES 162").first), "in", "a screenshot link opens its route last: nothing to wait for");
});

/** Opens the link with every search source in, on the campus above: what it pins, picks and misses. */
async function opened(search: string) {
  Object.assign(globalThis, { location: { search, hash: "" }, addEventListener() {} });
  const picked: string[] = [];
  ui.set({ linkMiss: "", shown: null }), reach.close();
  bind({ search: s.search, find: s.find, pickRoom: (p: Spot) => picked.push(spotName(p)), clearShown: () => ui.set({ shown: null }),
    showAll: (q: string, guess?: boolean) => ui.set({ shown: { q, guess, spots: s.closest(q, true, true) as Spot[] } }) } as unknown as Actions);
  const link = viewLink({ go: () => picked.push("stop"), redraw() {}, dev: false } as unknown as Parameters<typeof viewLink>[0]);
  await link.open(Promise.resolve());
  const { shown, linkMiss } = ui.get();
  return { link, picked, shown: shown && { q: shown.q, guess: shown.guess, spots: shown.spots.map(spotName) }, miss: linkMiss, from: reach.get().from, max: reach.get().max };
}

test("a search's link pins what it pinned; found by nothing, it is a miss", async () => {
  assert.equal(findQuery({ q: " public art " }), "?find=public+art");
  const { link, shown, miss } = await opened(findQuery({ q: "straddle" }));
  assert.deepEqual([shown, miss], [{ q: "straddle", guess: false, spots: ["L-Straddle"] }, ""]);
  assert.deepEqual([link.whole, link.linked], [false, true], "its loading screen waits for the pins, not for the whole campus");
  ui.set({ wording: { phrases: null, vectors: null } });
  for (const guess of [false, true]) {
    const r = await opened(findQuery({ q: "qqzzx", guess }));
    assert.deepEqual([r.shown, r.miss], [null, "qqzzx"]);
  }
  assert.equal((await opened("?find=+")).link.linked, false, "no words, no link");
});

test("a guess's link waits for what words mean, then pins guesses", async () => {
  const q = findQuery({ q: "straddle", guess: true });
  assert.equal(q, "?find=straddle&guess");
  ui.set({ wording: null });
  let done = false;
  const all = opened(q).then((r) => ((done = true), r));
  await new Promise((r) => setTimeout(r));
  assert.equal(done, false);
  ui.set({ wording: { phrases: null, vectors: null } });
  assert.deepEqual((await all).shown, { q: "straddle", guess: true, spots: ["L-Straddle"] });
});

test("a reach map's link opens it from the same place at the same minutes; a building or junk is a miss", async () => {
  assert.equal(reachQuery(es, 10), "?reach=ES+162");
  assert.equal(reachQuery(art, 5), "?reach=L-Straddle+%4030%2C0&min=5");
  const room = await opened(reachQuery(es, 10)), place = await opened(reachQuery(art, 5));
  assert.deepEqual([room.from, room.max, room.picked, room.link.linked], [es, 10, ["ES 162", "stop"], true], "the room picked is no longer framed once the reach map opens");
  assert.deepEqual([place.from && spotName(place.from), place.max], ["L-Straddle", 5]);
  for (const q of ["MacEwan Hall", "qqzzx"]) {
    const r = await opened(`?reach=${q}`);
    assert.deepEqual([r.from, r.miss, r.picked], [null, q, []]);
  }
  for (const m of ["0", "21", "2.5", "x", "", "-3"]) assert.equal(readMin(`?min=${m}`), 10, m);
  assert.deepEqual([readMin("?min=1"), readMin("?min=20"), readMin("")], [1, 20, 10]);
});

test("a reach map from the user's location, or from a building's door, has no link", () => {
  assert.equal(reachQuery({ kind: "here", name: "Your location", sub: "GPS", x: 1, z: 2 }, 5), "");
  assert.equal(reachQuery({ kind: "entrance", name: "Earth Sciences", sub: "Way in", x: 100, z: 0, floorId: "ES/F01" }, 5), "");
});
