import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { merge, navigator, type Place } from "../nav.ts";
import { BEST, minutes } from "../prefs.ts";
import { reachFrom, reachMinutes, wayTo } from "../reach/search.ts";
import { fairest, firstOfEach, type Person } from "./fairest.ts";
import { due } from "./beacon.ts";
import { cardOver, silent } from "./live.ts";
import { findPick, meetQuery, readMeet, secret } from "./share.ts";

const node = (id: string, kind: NavNode["kind"], floorId = "A/F1"): NavNode => ({ id, floorId, point: [0, 0], kind, ...(kind === "space" ? { spaceId: id } : {}) });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });
const at = (n: NavNode): Place => ({ id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] });
const always = () => true;

/** 80 m are a minute. Three rooms r1 to r3 on a corridor c0 - c1 - c2 - c3, 160 m apart, r1 at c0, r2 at c1, r3 at c3; a café at each corridor
 *  node, one behind a card door, one in building B, and one no way leads to. */
const nav: NavGraph = {
  nodes: [node("r1", "space"), node("r2", "space"), node("r3", "space"), ...[0, 1, 2, 3].map((k) => node(`c${k}`, "corridor")), node("card", "corridor"), node("island", "corridor"),
    node("B/x", "exit", "B/F1"), node("B/c", "corridor", "B/F1")],
  edges: [edge("r1", "c0", 0), edge("r2", "c1", 0), edge("r3", "c3", 0), edge("c0", "c1", 160), edge("c1", "c2", 160), edge("c2", "c3", 160),
    edge("c1", "card", 1, { locked: true }), edge("c2", "B/x", 8), edge("B/x", "B/c", 8)],
};
const find = navigator(nav), ix = (id: string) => nav.nodes.findIndex((n) => n.id === id);
const person = (id: string, closed: (b: string) => boolean = () => false): Person => {
  const reach = reachFrom(find.prices(at(nav.nodes[ix(id)]), BEST)!, closed);
  return { reach, min: reachMinutes(reach, "normal") };
};
const place = (...ids: string[]) => ({ place: ids.join("+"), ends: ids.map(ix) });
const all = ["c0", "c1", "c2", "c3", "card", "island", "B/c"].map((id) => place(id));

test("the shortest longest walk goes first, ties by the total, and each one's minutes are said", () => {
  const { meetings } = fairest(all, [person("r1"), person("r2"), person("r3")], always);
  assert.deepEqual(meetings.map((m) => [m.place, m.longest, m.walks.map((w) => w.minutes)]), [
    ["c1", 4, [2, 1, 4]], // as long as c2 for the last one, 6 minutes walked in all, not 8
    ["c2", 4, [4, 2, 2]],
    ["B/c", 4, [4, 2, 2]],
    ["c0", 6, [1, 2, 6]],
    ["c3", 6, [6, 4, 1]],
  ]);
  // the least walking in all would send r3 twice as far as anyone need go
  const two = fairest(all, [person("r1"), person("r1"), person("r1"), person("r3")], always).meetings;
  assert.deepEqual([two[0].place, two.find((m) => m.place === "c0")!.total < two[0].total], ["c1", true]);
});

test("places behind a card door, with no way, closed on arrival or in a building closed by then are left out", () => {
  const who = [person("r1"), person("r3")];
  assert.ok(!fairest(all, who, always).meetings.some((m) => m.place === "card" || m.place === "island"));
  const hours = fairest(all, who, (p, min) => p !== "c2" || min < 3); // c2 closes in 3 minutes, r1 is there in 4
  assert.deepEqual([hours.shut, hours.meetings.some((m) => m.place === "c2")], [1, false]);
  const shut = (b: string) => b === "B";
  assert.ok(!fairest(all, [person("r1", shut), person("r3", shut)], always).meetings.some((m) => m.place === "B/c"));
  assert.deepEqual(fairest([place("island")], who, always).stuck, [0, 1]);
});

test("a place known only by its building is met at the way in best for each", () => {
  const [m] = fairest([place("c0", "c3")], [person("r1"), person("r3")], always).meetings;
  assert.deepEqual(m.walks, [{ minutes: 1, meters: 0, node: ix("c0") }, { minutes: 1, meters: 0, node: ix("c3") }]);
});

test("someone in a building starts at whichever way in is best for the place", () => {
  const reach = reachFrom(find.prices(at(nav.nodes[ix("c0")]), BEST)!, () => false, [ix("c3")]), min = reachMinutes(reach, "normal");
  assert.deepEqual([min[ix("c1")], min[ix("c2")]], [2, 2]);
  assert.deepEqual(wayTo(reach, ix("c2")).map((n) => n.id), ["c3", "c2"]);
});

test("on the real campus graph each one's minutes and way are the router's own for that pair", () => {
  const dir = new URL("../../../../data/graph/", import.meta.url);
  const campus = merge(readdirSync(dir).filter((f) => f !== "inputs.json").map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as NavGraph)), route = navigator(campus);
  const starts = ["MS", "TFDL", "ENG"].map((b, i) => campus.nodes.filter((n) => n.kind === "space" && n.id.startsWith(`${b}/`))[40 + i]);
  const people = starts.map((n) => {
    const reach = reachFrom(route.prices(at(n), BEST)!, () => false);
    return { reach, min: reachMinutes(reach, "normal") };
  });
  const spots = (JSON.parse(readFileSync(new URL("../../../../data/places.json", import.meta.url), "utf8")).places as { kind: string; name: string; x: number; z: number; floorId: string | null }[])
    .filter((p) => p.floorId && /^(food|cafe)$/.test(p.kind)).map((p): Place & { name: string } => ({ id: "", name: p.name, floorId: p.floorId!, x: p.x, z: p.z }));
  const { meetings } = fairest(spots.map((place) => ({ place, ends: [route.at(place)!] })), people, always);
  assert.ok(meetings.length > 20);
  const long = (way: NavNode[]) => way.slice(1).reduce((s, n, k) => s + Math.hypot(n.point[0] - way[k].point[0], n.point[1] - way[k].point[1]), 0);
  for (const m of meetings) for (const [i, w] of m.walks.entries()) {
    const r = route(at(starts[i]), m.place, BEST)!, say = `${starts[i].id} to ${m.place.name}`;
    assert.equal(w.minutes, minutes(r.meters, "normal", r.seconds), say);
    // of two ways of one price either may be taken: one may name one more node of a straight corridor
    const way = wayTo(people[i].reach, w.node), [few, more] = [way, r.nodes].sort((a, b) => a.length - b.length);
    assert.deepEqual([way[0].id, way.at(-1)!.id], [r.nodes[0].id, r.nodes.at(-1)!.id], say);
    assert.deepEqual(few.filter((n) => !more.includes(n)).map((n) => n.id), [], say);
    assert.ok(Math.abs(long(way) - long(r.nodes)) < 0.05, `${say}: ${long(way)} m, not ${long(r.nodes)} m`);
  }
});

test("places of one name on one floor are one row, its fairest", () => {
  const { meetings } = fairest(all, [person("r1"), person("r3")], always);
  assert.deepEqual(firstOfEach(meetings, (p) => p[0]).map((m) => m.place), [meetings[0].place, "B/c"]);
});

const cafe = (x: number, name = "Tim Hortons") => ({ kind: "cafe" as const, name, sub: "Café", x, z: -3.4 });

test("a link holds a meeting's id and nothing else; whatever cannot be one opens nothing", () => {
  const id = secret();
  assert.equal(readMeet(meetQuery(id)), id);
  assert.notEqual(secret(), id);
  assert.equal(readMeet("?from=MS&to=ST"), null);
  assert.deepEqual(["?meet=", "?meet=coffee&from=MS", "?meet=../../../etc/passwd..."].map(readMeet), ["", "", ""]);
});

test("the place a room names is that very one, else the row its floor's places of the name have", () => {
  const found = [{ place: { ...cafe(5), floorId: "MS/F01" } }, { place: { ...cafe(9), floorId: "MS/F02" } }];
  assert.equal(findPick(found, "Tim Hortons @9,-3,MS/F02"), found[1]);
  assert.equal(findPick(found, "Tim Hortons @7,-3,MS/F01"), found[0]);
  assert.equal(findPick(found, "Tim Hortons @7,-3,MS/F09"), undefined);
});

test("a building picked over Meet shows its card till it closes; the one behind a place's card does not", () => {
  type Now = Parameters<typeof cardOver>[1];
  const now = (b: string | null, place = false, route = false) => ({ building: b && { id: b }, place: place ? {} : null, route: route ? {} : null }) as unknown as Now;
  assert.equal(cardOver(null, now("MS")), "MS");
  assert.equal(cardOver("MS", now("ST")), "ST");
  assert.equal(cardOver("MS", now("MS", true)), "MS", "one of its rooms was picked from its card");
  assert.equal(cardOver("MS", now("ST", true)), null);
  assert.equal(cardOver(null, now("MS", true)), null, "a place picked in Meet, in that building");
  assert.equal(cardOver("MS", now(null)), null);
  assert.equal(cardOver("MS", now("ST", false, true)), null, "a route picks a building itself");
});

test("a walk is told every few metres, a stand now and then, a floor or leaving campus soon", () => {
  const pos = (x: number, floor: string | null = null) => ({ x, z: 0, floor, still: false }), was = { pos: pos(0), when: 0 };
  assert.ok(due(null, null, 0));
  assert.deepEqual([due(was, pos(9), 2900), due(was, pos(9), 3000), due(was, pos(1), 3000), due(was, pos(1), 20_000)], [false, true, false, true]);
  assert.ok(due(was, pos(0, "MS/F01"), 3000) && due(was, null, 3000) && !due({ pos: null, when: 0 }, null, 3000));
});

test("someone not heard of is said to be last seen, by the room's clock", () => {
  const p = { n: 1, name: "", pos: null, at: 1000_000 };
  assert.deepEqual([silent(p, { skew: 0 }, 1_045_000), silent(p, { skew: 0 }, 1_060_000), silent(p, { skew: 0 }, 1_130_000), silent(p, { skew: -90_000 }, 1_130_000)], [0, 1, 2, 0]);
});
