import assert from "node:assert/strict";
import { test } from "node:test";
import type { Socket } from "./room.ts";
import { openRoom } from "./room.ts";
import { roomHere, roomOf } from "./roomHere.ts";
import { FULL, LASTS, MAX_OPEN, MAX_PEOPLE, OVER, readSay, type At, type News, type Say } from "./talk.ts";

const pos = (x: number, z = 0): At => ({ x, z, floor: null, still: false }), key = (c: string) => c.repeat(22).slice(0, 22);
/** A phone at the room: what it heard last, and the code it was closed with. */
function phone(at: ReturnType<typeof roomHere>) {
  let kept: unknown = null;
  const p = {
    news: null as News | null, raw: "", closed: 0,
    send: (s: string) => void ((p.raw = s), s !== "pong" && (p.news = JSON.parse(s))),
    close: (code = 0) => void (p.closed = code), serializeAttachment: (v: unknown) => void (kept = v), deserializeAttachment: () => kept,
    say: (m: Say) => at.room.webSocketMessage(p as Socket, JSON.stringify(m)),
  };
  return p;
}
async function two(t: import("node:test").TestContext) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_800_000_000_000 });
  const at = roomHere(), a = phone(at), b = phone(at);
  await at.enter(a, "food");
  await a.say({ t: "in", key: key("a"), name: "Ana", pos: pos(10) });
  await at.enter(b, null);
  return { at, a, b };
}

test("everyone sees each other move; a key is told to nobody", async (t) => {
  const { a, b } = await two(t);
  assert.deepEqual([b.news!.you, b.news!.watching, b.news!.people], [null, 1, [{ n: 1, name: "Ana", pos: pos(10), at: Date.now() }]]);
  await b.say({ t: "in", key: key("b"), name: "", pos: pos(500) });
  assert.deepEqual([a.news!.you, b.news!.you, a.news!.people.map((p) => p.pos!.x)], [1, 2, [10, 500]]);
  t.mock.timers.tick(3000);
  await b.say({ t: "at", pos: pos(490) });
  assert.equal(a.news!.people[1].pos!.x, 490);
  assert.ok(!a.raw.includes(key("b")) && !b.raw.includes("key"));
});

test("a new person asks for a new place, their steps do not; the first answer counts, and an old one never", async (t) => {
  const { a, b } = await two(t);
  await b.say({ t: "in", key: key("b"), name: "", pos: null });
  assert.equal(a.news!.rev, 1, "not on campus yet: nobody to meet");
  t.mock.timers.tick(3000);
  await b.say({ t: "at", pos: pos(500) });
  assert.equal(a.news!.rev, 2);
  await a.say({ t: "pick", pick: "Old", rev: 1, hand: false });
  await a.say({ t: "pick", pick: "Cinnzeo", rev: 2, hand: false });
  await b.say({ t: "pick", pick: "Tim Hortons", rev: 2, hand: false });
  assert.deepEqual([a.news!.pick, b.news!.pick, b.news!.pickRev], ["Cinnzeo", "Cinnzeo", 2]);
  for (const p of [null, pos(480), null, pos(470)]) t.mock.timers.tick(3000), await b.say({ t: "at", pos: p });
  assert.equal(a.news!.rev, 2, "a fix that leaves campus and comes back moves nobody's place");
});

test("a place picked by hand stays when more people join, till another kind is asked for", async (t) => {
  const { a, b } = await two(t);
  await b.say({ t: "pick", pick: "Mine", rev: 1, hand: true });
  assert.equal(a.news!.pick, null, "only who shares may pick");
  await a.say({ t: "pick", pick: "Mine", rev: 1, hand: true });
  await b.say({ t: "in", key: key("b"), name: "", pos: pos(500) });
  await b.say({ t: "pick", pick: "Found", rev: b.news!.rev, hand: false });
  assert.deepEqual([a.news!.pick, a.news!.hand], ["Mine", true]);
  await b.say({ t: "kind", kind: "coffee" });
  assert.deepEqual([a.news!.kind, a.news!.pick, a.news!.hand], ["coffee", null, false]);
});

test("who stops sharing is gone, who only drops off is last seen where they were, and is the same person when back", async (t) => {
  const { at, a, b } = await two(t);
  await b.say({ t: "in", key: key("b"), name: "Bo", pos: pos(500) });
  await at.leave(b);
  assert.deepEqual([a.news!.people.length, a.news!.watching], [2, 0]);
  t.mock.timers.tick(120_000);
  const again = phone(at);
  await at.enter(again, null);
  await again.say({ t: "in", key: key("b"), name: "Bo" });
  assert.deepEqual([again.news!.you, again.news!.people[1], again.news!.rev], [2, { n: 2, name: "Bo", pos: pos(500), at: Date.now() - 120_000 }, 2]);
  await again.say({ t: "out", key: key("b") });
  assert.deepEqual([a.news!.people.map((p) => p.n), again.news!.you, again.news!.watching], [[1], null, 1]);
});

test("a phone is one person, and can take them out on a new line", async (t) => {
  const { at, a, b } = await two(t);
  await a.say({ t: "in", key: key("x"), name: "Ghost", pos: pos(1) });
  assert.deepEqual(a.news!.people.map((p) => p.name), ["Ana"]);
  await at.leave(a);
  const again = phone(at);
  await at.enter(again, null);
  await again.say({ t: "out", key: key("a") });
  assert.deepEqual([b.news!.people, again.news!.said, b.news!.said], [[], "left", undefined]);
});

test("a room that slept knows everyone still, and keeps one position each", async (t) => {
  const { at, a, b } = await two(t);
  t.mock.timers.tick(6000);
  await a.say({ t: "at", pos: pos(77) });
  at.sleep();
  await b.say({ t: "in", key: key("b"), name: "", pos: pos(500) });
  assert.deepEqual([a.news!.you, a.news!.people.map((p) => p.pos!.x)], [1, [77, 500]]);
  const kept = at.kept.get("room")!;
  assert.ok(!kept.includes('"x":10,'), "no earlier position");
});

test("after 2 hours, or once all have left, nothing is kept and the link opens nothing", async (t) => {
  const { at, a, b } = await two(t);
  t.mock.timers.tick(LASTS);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual([a.closed, b.closed, at.kept.size], [OVER, OVER, 0]);
  const late = phone(at);
  await at.enter(late, null);
  assert.equal(late.closed, OVER);

  const next = roomHere(), one = phone(next);
  await next.enter(one, "food");
  await one.say({ t: "in", key: key("a"), name: "", pos: pos(1) });
  await one.say({ t: "out", key: key("a") });
  assert.equal(next.kept.size, 1);
  await next.leave(one);
  assert.equal(next.kept.size, 0);
});

test("full rooms and floods are turned away", async (t) => {
  const { at, a } = await two(t);
  for (let i = 1; i < MAX_PEOPLE; i++) {
    const p = phone(at);
    await at.enter(p, null);
    await p.say({ t: "in", key: key(`${i}`), name: "", pos: pos(i) });
    assert.equal(p.news!.you, i + 1);
  }
  const ninth = phone(at);
  await at.enter(ninth, null);
  await ninth.say({ t: "in", key: key("z"), name: "", pos: pos(9) });
  assert.deepEqual([ninth.news!.you, ninth.news!.people.length, ninth.news!.said, a.news!.said], [null, MAX_PEOPLE, "full", undefined]);
  let last = ninth;
  for (let i = MAX_PEOPLE + 2; i <= MAX_OPEN; i++) await at.enter((last = phone(at)), null);
  assert.equal(last.closed, FULL);
  for (let i = 0; i < 50; i++) await a.say({ t: "at", pos: pos(i) });
  assert.equal(a.closed, 1008);
});

test("a message is taken apart, and what is odd in it refused or cut", () => {
  const read = (m: unknown) => readSay(JSON.stringify(m));
  assert.deepEqual(read({ t: "in", key: key("a"), name: "  Zoë\n\u202Eevil " + "x".repeat(50), pos: { x: 1.23456, z: -2, floor: "MS/F01", still: 1, lat: 51 } }),
    { t: "in", key: key("a"), name: "Zoë evil xxxxxxxxxxxxxxx", pos: { x: 1.2, z: -2, floor: "MS/F01", still: false } });
  assert.deepEqual(read({ t: "at", pos: { x: 1, z: 1, floor: "<b>" } }), { t: "at", pos: { x: 1, z: 1, floor: null, still: false } });
  for (const bad of [null, 5, [], {}, { t: "at" }, { t: "at", pos: { x: 1e9, z: 0 } }, { t: "at", pos: { x: "1", z: 0 } }, { t: "in", key: "short", name: "", pos: null }, { t: "kind", kind: "castle" }, { t: "pick", pick: "x".repeat(200), rev: 1 }, { t: "pick", pick: "x", rev: "1" }])
    assert.equal(read(bad), null, JSON.stringify(bad));
  assert.equal(readSay("{"), null);
  assert.equal(readSay(" ".repeat(2000)), null);
});

test("only this site's pages open a room, and not too many a minute", async () => {
  const id = key("i"), asked: unknown[] = [], rooms = { idFromName: (n: string) => n, get: (n: unknown) => (asked.push(n), { fetch: async () => new Response("in") }) };
  const req = (headers: Record<string, string>, path = `/api/meet/${id}`) => ({ url: `https://map.example${path}`, headers: new Headers(headers) }) as Request;
  const own = { Upgrade: "websocket", Origin: "https://map.example" }, limit = (success: boolean) => ({ limit: async () => ({ success }) });
  assert.equal((await openRoom(req(own), rooms, limit(true))).status, 200);
  assert.deepEqual(asked, [id]);
  assert.equal((await openRoom(req({ ...own, Origin: "https://other.example" }), rooms)).status, 403);
  assert.equal((await openRoom(req({ Origin: own.Origin }), rooms)).status, 404);
  assert.equal((await openRoom(req(own, "/api/meet/short"), rooms)).status, 404);
  assert.equal((await openRoom(req(own))).status, 503);
  assert.equal((await openRoom(req(own), rooms, limit(false))).status, 429);
  assert.equal(roomOf(id), roomOf(id));
});
