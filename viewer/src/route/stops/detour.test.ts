import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavNode } from "../../../../schema/floorplan";
import { atOnce } from "../../paced.ts";
import { navigator } from "../nav.ts";
import { BEST } from "../prefs.ts";
import { reachFrom } from "../reach/search.ts";
import { detours, reversed, type Asked } from "./detour.ts";
import { trip } from "../tour.ts";

// A corridor a - b - c - d, 80 m (a minute) between, with a place off it at each letter's capital: B 40 m off b, C 10 m off c behind a card door,
// D 20 m past d; U is up a stair from b, 8 m of rise in 20 m
const nodes = (["a", "b", "c", "d", "B", "C", "D", "U"] as const).map((id, i): NavNode => ({ id, floorId: id === "U" ? "X/F2" : "X/F1", point: [i * 80, 0], kind: "corridor" }));
const e = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });
const edges = [e("a", "b", 80), e("b", "c", 80), e("c", "d", 80), e("b", "B", 40), e("c", "C", 10, { locked: true }), e("d", "D", 20), e("b", "U", 20, { kind: "stair", rise: 8 } as Partial<NavEdge>)];
const at = (id: string) => ({ id, floorId: id === "U" ? "X/F2" : "X/F1", x: 0, z: 0 });
const find = navigator({ nodes, edges }), minutes = (w: { meters: number; seconds: number }) => w.meters / 80 + w.seconds / 60;
const ask = (pts: string[], ids: string[], more: Partial<Asked<string, ReturnType<typeof at>>> = {}) => atOnce(detours({ find, prefs: BEST, pts: pts.map(at), loop: false, places: ids.map((id) => ({ place: id, ends: [at(id)] })),
  route: (ps) => trip((i, j) => find(ps[i], ps[j], BEST), ps.length, true, more.loop ?? false), minutes, closedAt: () => () => false, fits: () => true, n: 3, ...more }));

test("the least added first, in minutes of the way there and back to the route; a card door is left out", () => {
  const { base, found } = ask(["a", "d"], ["B", "C", "D", "U"]);
  assert.equal(minutes(base!), 3);
  assert.deepEqual(found.map((x) => x.place), ["D", "B", "U"]);
  assert.deepEqual(found.map((x) => +(minutes(x.trip) - 3).toFixed(3)).slice(0, 2), [0.5, 1]);
  assert.deepEqual(found.map((x) => +x.there.toFixed(3)).slice(0, 2), [3.25, 1.5]);
});

test("a trip that needs a card itself keeps the places on its way", () => {
  assert.deepEqual(ask(["a", "C"], ["B", "D"]).found.map((x) => x.place), ["B", "D"]);
});

test("a trip that needs a card itself does not go through a closed construction area for a stop", () => {
  const shut = navigator({ nodes, edges: edges.map((x) => (x.to === "D" ? { ...x, closed: "No entry." } : x)) });
  const route = (ps: ReturnType<typeof at>[]) => trip((i, j) => shut(ps[i], ps[j], BEST), ps.length, true, false);
  assert.deepEqual(ask(["a", "C"], ["B", "D"], { find: shut, route }).found.map((x) => x.place), ["B"]);
});

test("each place is put in the leg where it adds least, on the way back of a round trip too", () => {
  assert.deepEqual(ask(["a", "c", "d"], ["B", "D"]).found.map((x) => [x.place, x.leg]), [["D", 1], ["B", 0]]);
  assert.deepEqual(ask(["d", "a", "c"], ["D"], { loop: true }).found.map((x) => [x.place, x.leg]), [["D", 0]]);
});

test("a place that will not do when the walker is there gives way to the next", () => {
  assert.deepEqual(ask(["a", "d"], ["B", "D"], { n: 1, fits: (p, there) => p !== "D" || there < 3 }).found.map((x) => x.place), ["B"]);
});

test("reversed: the walks to a place, stairs and all", () => {
  const p = find.prices(at("U"), BEST)!, r = reachFrom(reversed(p), () => false), to = find(at("a"), at("U"), BEST)!, from = find(at("U"), at("a"), BEST)!;
  assert.notEqual(to.seconds, from.seconds);
  assert.deepEqual([r.meters[0], r.seconds[0]], [to.meters, to.seconds]);
});
