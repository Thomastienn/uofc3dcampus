import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import type { Hit } from "../../ui/store.ts";
import { merge, navigator, type Place } from "../nav.ts";
import { BEST, minutes } from "../prefs.ts";
import { reachFrom, reachMinutes, wayTo } from "../reach/search.ts";
import { fairest, firstOfEach, type Person } from "./fairest.ts";
import { cardOver, meet } from "./live.ts";
import { findPick, findStart, meetQuery, openLink, readMeet, startText } from "./share.ts";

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
  assert.deepEqual(m.walks, [{ minutes: 1, node: ix("c0") }, { minutes: 1, node: ix("c3") }]);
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
  for (const m of meetings) for (const [i, w] of m.walks.entries()) {
    const r = route(at(starts[i]), m.place, BEST)!, say = `${starts[i].id} to ${m.place.name}`;
    assert.equal(w.minutes, minutes(r.meters, "normal", r.seconds), say);
    assert.deepEqual(wayTo(people[i].reach, w.node).map((n) => n.id), r.nodes.map((n) => n.id), say);
  }
});

test("places of one name on one floor are one row, its fairest", () => {
  const { meetings } = fairest(all, [person("r1"), person("r3")], always);
  assert.deepEqual(firstOfEach(meetings, (p) => p[0]).map((m) => m.place), [meetings[0].place, "B/c"]);
});

const building: Hit = { id: "MS", name: "Mathematical Sciences", sub: "" }, room: Hit = { b: "TFDL", bName: "", f: "TFDL/F02", level: "02", room: "210" };
const cafe = (x: number, name = "Tim Hortons") => ({ kind: "cafe" as const, name, sub: "Café", x, z: -3.4 });
const search = (t: string): Hit[] => (t === "Tim Hortons" ? [cafe(5), cafe(120.2), cafe(300)] : /^MS/.test(t) ? [room, building] : t === "TFDL 210" ? [room] : t === "Tim" ? [cafe(5)] : []);
const NOW = Date.parse("2027-01-14T18:00:00Z");

test("a link holds the kind, when it was started, each start in order and the place found, and finds the same ones again", () => {
  const link = readMeet(meetQuery({ id: NOW, kind: "coffee", starts: [building, room, cafe(120.2)], pick: cafe(5) }), NOW)!;
  assert.deepEqual(link, { id: NOW, kind: "coffee", from: ["MS", "TFDL 210", "Tim Hortons @120,-3"], pick: "Tim Hortons @5,-3" });
  assert.deepEqual(link.from.map((t) => findStart(t, search)), [building, room, cafe(120.2)]);
});

test("whatever else a link says is left out: another kind, a time to come, more people than fit, endless text", () => {
  assert.equal(readMeet("?from=MS&to=ST"), null);
  assert.deepEqual(readMeet("?meet=castle&id=__proto__&from=&from=%20"), { id: 0, kind: "food", from: [], pick: null });
  assert.equal(readMeet(`?meet=food&id=${(NOW + 1e8).toString(36)}`, NOW)!.id, 0);
  assert.equal(readMeet(`?meet=food${"&from=MS".repeat(9)}`)!.from.length, 5);
  assert.deepEqual(readMeet(`?meet=food&from=${"x".repeat(5000)}&pick=${"x".repeat(5000)}`), { id: 0, kind: "food", from: [], pick: null });
});

test("a place that is gone is not found, rather than another like it", () => {
  assert.equal(findStart("gone @1,2", search), undefined);
  assert.equal(findStart("Tim Hortons @900,-3", search), undefined, "its namesake 600 m off");
  assert.equal(findStart("Tim", search), undefined, "near its name");
  assert.equal(findStart("MS 9999", search), undefined, "a room that search answers with another");
  assert.deepEqual(findStart("Tim Hortons @130,-3", search), cafe(120.2), "moved a little");
});

test("a link opens on the answer for whoever is in it, on the question for a new friend, and adds an answer it lacks", () => {
  const link = { id: NOW, kind: "food" as const, from: ["MS", "TFDL 210"], pick: null };
  const open = (mine: string[], from = link.from) => { const { starts, me, lost, unsent } = openLink({ ...link, from }, mine, search); return [starts.map(startText), me, lost, unsent]; };
  assert.deepEqual(open([]), [["MS", "TFDL 210"], null, 0, false]);
  assert.deepEqual(open(["MS"]), [["MS", "TFDL 210"], 0, 0, false]);
  assert.deepEqual(open(["MS", "Tim Hortons @5,-3"]), [["Tim Hortons @5,-3", "TFDL 210"], 0, 0, true], "moved since the link was sent");
  assert.deepEqual(open(["Tim Hortons @5,-3"]), [["MS", "TFDL 210", "Tim Hortons @5,-3"], 2, 0, true], "two friends answered one link at once");
  assert.deepEqual(open([], ["gone", "TFDL 210"]), [["TFDL 210"], null, 1, false]);
  assert.deepEqual(open(["TFDL 210"], ["gone", "TFDL 210"]), [["TFDL 210"], 0, 1, false]);
  assert.deepEqual(open(["gone"], ["MS", "gone"]), [["MS"], null, 0, false], "their own place is gone: asked again");
  assert.deepEqual(open(["TFDL 210"], Array(5).fill("MS"))[1], null, "no room for one more");
});

test("the place a link was sent with is that very one, else the row its floor's places of the name have", () => {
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

const ms = { id: "MS", name: "Mathematical Sciences" }, st = { id: "ST", name: "Science Theatres" };
test("the first person says where they are and has a link; the friend's answer keeps the order", () => {
  meet.start();
  assert.equal(meet.get().ask, "me");
  meet.answer(ms);
  assert.deepEqual([meet.get().me, meet.get().ask, meet.get().unsent], [0, null, true]);
  meet.sent();
  meet.join({ id: 1, kind: "food", starts: [ms], me: null, lost: 0, pick: null, unsent: false });
  assert.equal(meet.get().ask, "me");
  meet.answer(st);
  assert.deepEqual([meet.get().starts, meet.get().me], [[ms, st], 1]);
  meet.setAsk("me");
  meet.answer(ms);
  assert.deepEqual([meet.get().starts, meet.get().me], [[ms, ms], 1], "changing one's own place adds no one");
});

test("someone put in by hand is not the user, and can be taken out again", () => {
  meet.start(), meet.answer(ms), meet.setAsk(1), meet.answer(st);
  assert.deepEqual([meet.get().starts, meet.get().me], [[ms, st], 0]);
  meet.remove(1);
  assert.deepEqual([meet.get().starts, meet.get().me], [[ms], 0]);
  meet.join({ id: 1, kind: "food", starts: [ms, st], me: 1, lost: 0, pick: null, unsent: false });
  assert.equal(meet.get().ask, null, "in it already: the answer, no question");
  meet.remove(0);
  assert.equal(meet.get().me, 0);
});

test("leaving the question goes back to the answer, or out where there is none", () => {
  meet.start(), meet.skip();
  assert.equal(meet.get().on, false);
  meet.start(), meet.answer(ms), meet.setAsk(1), meet.skip();
  assert.deepEqual([meet.get().on, meet.get().ask], [true, null]);
});
