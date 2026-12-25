// The search against news as a room would send it, on a corridor of 160 m stretches.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import type { Actions } from "../../ui/actions.ts";
import type { News, Say } from "./room/talk.ts";

let hear = (_: News) => {};
const sent: Say[] = [];
Object.assign(globalThis, {
  WebSocket: class { readyState = 1; onmessage?: (e: { data: string }) => void; constructor() { hear = (n) => this.onmessage?.({ data: JSON.stringify(n) }); } send(s: string) { sent.push(JSON.parse(s)); } close() {} },
  location: { origin: "http://here" }, document: Object.assign(new EventTarget(), { hidden: false }), addEventListener() {}, removeEventListener() {},
});
const { meet } = await import("./live.ts"), { middle } = await import("./middle.ts"), { bind } = await import("../../ui/store.ts"), { navigator } = await import("../nav.ts");
const X = [0, 160, 320, 480, 520], node = (k: number): NavNode => ({ id: `c${k}`, floorId: "outdoor", point: [X[k], 0], kind: "corridor" });
const nav: NavGraph = { nodes: X.map((_, k) => node(k)), edges: [0, 1, 2, 3].map((k): NavEdge => ({ from: `c${k}`, to: `c${k + 1}`, kind: "walk", meters: X[k + 1] - X[k], accessible: true })) };
const at = (x: number) => ({ x, z: 0, floor: null, still: false });
const news = (xs: number[], more: Partial<News> = {}): News => ({ kind: "food", pick: null, hand: false, rev: 1, pickRev: 0, until: Date.now() + 1e6, now: Date.now(), you: 1, watching: 0, people: xs.map((x, i) => ({ n: i + 1, name: "", pos: at(x), at: Date.now() })), ...more });
const cafe = (k: number) => ({ kind: "cafe" as const, name: `Café ${k}`, sub: "", x: X[k], z: 0 });
bind({ ofKind: () => [1, 2, 3].map(cafe) } as unknown as Actions);
const find = navigator(nav), search = middle(async () => find, async (s) => ("kind" in s && "x" in s ? [{ at: { id: "", floorId: "outdoor", x: s.x, z: s.z } }] : []));
meet.subscribe(() => search.check());
after(() => meet.close());
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 1)); };
const open = async (n: News) => { meet.close(), meet.join("A".repeat(22)), (sent.length = 0), hear(n); await settle(); };
const picks = () => sent.flatMap((m) => (m.t === "pick" ? [m] : []));

test("two people get the fairest place, and it is told to the room for the news it was found for", async () => {
  await open(news([0, 320], { rev: 4 }));
  assert.deepEqual(meet.get().picked!.place, cafe(1));
  assert.deepEqual(picks()[0], { t: "pick", pick: "Café 1 @160,0", rev: 4, hand: false });
});

test("nobody who is there already is sent on when one more joins", async () => {
  await open(news([480, 470, 0], { pick: "Café 3 @480,0", rev: 3, pickRev: 2 }));
  assert.equal(picks()[0].pick, "Café 3 @480,0");
});

test("one who sits at the place stays there while their position wanders; one 40 m short of it is not there yet", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const go = { pick: "Café 3 @480,0", rev: 3, pickRev: 3 }, step = async (xs: number[]) => (t.mock.timers.tick(10_000), hear(news(xs, go)), await settle(), meet.get().there);
  await open(news([0, 520], go));
  assert.deepEqual(meet.get().there, []);
  assert.deepEqual(await step([0, 480]), [2]);
  assert.deepEqual(await step([0, 520]), [2]);
  assert.deepEqual(await step([0, 320]), []);
});

test("the last one on the way keeps the place; one alone with none has nothing to find, and walking on does not hang the page", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  await open(news([0, 320]));
  hear(news([0], { pick: "Café 1 @160,0", pickRev: 1 }));
  await settle();
  assert.equal(meet.get().picked!.walks[0].meters, 160);
  t.mock.timers.tick(10_000);
  hear(news([60], { kind: "coffee", rev: 2 }));
  await settle();
  assert.deepEqual([meet.get().picked, meet.get().found, meet.get().busy], [null, [], false]);
});

test("a step does not search again, 25 m do", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const same = { pick: "Café 1 @160,0", pickRev: 1 };
  await open(news([0, 320], same));
  const was = meet.get().found;
  t.mock.timers.tick(10_000);
  hear(news([10, 320], same));
  await settle();
  assert.equal(meet.get().found, was);
  hear(news([150, 320], same));
  await settle();
  assert.equal(meet.get().picked!.walks[0].meters, 0);
});
