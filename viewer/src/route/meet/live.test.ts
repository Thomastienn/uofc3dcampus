// This phone against a real room, over a stand-in for the browser's WebSocket.
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { Socket } from "./room.ts";
import { roomHere } from "./roomHere.ts";
import { OVER, type News } from "./talk.ts";

const store = new Map<string, string>(), events = new EventTarget();
let at = roomHere(), dialled: string[] = [], down = false, line: { drop(): void } | null = null;
class Wire {
  readyState = 0;
  onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void;
  private kept: unknown = null;
  private there: Socket = { send: (data) => this.readyState === 1 && this.onmessage?.({ data }), close: (code = 1005) => this.end(code), serializeAttachment: (v) => void (this.kept = v), deserializeAttachment: () => this.kept };
  constructor(url: string) {
    dialled.push(url);
    line = { drop: () => (void at.leave(this.there), this.end(1006)) };
    queueMicrotask(() => {
      if (down) return this.end(1006);
      this.readyState = 1;
      void at.enter(this.there, url.includes("new=food") ? "food" : null).then(() => this.readyState === 1 && this.onopen?.());
    });
  }
  send(s: string) { void at.room.webSocketMessage(this.there, s); }
  close() { if (this.readyState < 2) void at.leave(this.there), this.end(1000); }
  private end(code: number) { if (this.readyState < 3) (this.readyState = 3), this.onclose?.({ code }); }
}
Object.assign(globalThis, {
  WebSocket: Wire, location: { origin: "https://map.example" }, localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  document: Object.assign(events, { hidden: false }), addEventListener: () => {}, removeEventListener: () => {},
});
const { meet } = await import("./live.ts");
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
const still = (x: number) => ({ x, z: 0, floor: null, still: true });
const kept = () => JSON.parse(at.kept.get("room") ?? "null") as (News & { people: { key: string }[] }) | null;
function fresh(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: 1_800_000_000_000 });
  meet.close();
  store.clear();
  (at = roomHere()), (dialled = []), (down = false);
}

test("nothing goes out before the user shares; then one link holds them", async (t) => {
  fresh(t);
  meet.start();
  assert.deepEqual([meet.get().ask, meet.get().id, dialled.length], [true, "", 0]);
  meet.share("Ana", still(5));
  await settle();
  const { news, id, sharing } = meet.get();
  assert.deepEqual([news!.you, news!.people[0].name, sharing, dialled], [1, "Ana", true, [`wss://map.example/api/meet/${id}?new=food`]]);
});

test("stopping takes the user out and lets them watch; closing ends it for them", async (t) => {
  fresh(t);
  meet.start(), meet.share("", still(5));
  await settle();
  meet.stop();
  await settle();
  assert.deepEqual([meet.get().on, meet.get().sharing, meet.get().news!.people, kept()!.people], [true, false, [], []]);
  meet.share("", still(6));
  await settle();
  assert.equal(meet.get().news!.people.length, 1);
  meet.close();
  await settle();
  assert.deepEqual([meet.get().on, kept()], [false, null], "the last one out: the room is gone");
  t.mock.timers.tick(60_000);
  assert.equal(dialled.length, 1);
});

test("a dropped line is dialled again, and the user is the same person", async (t) => {
  fresh(t);
  meet.start(), meet.share("Ana", still(5));
  await settle();
  const { id } = meet.get();
  down = true;
  line!.drop();
  assert.equal(meet.get().lost, true);
  t.mock.timers.tick(1000);
  await settle();
  down = false;
  t.mock.timers.tick(2000);
  await settle();
  assert.deepEqual([meet.get().lost, meet.get().news!.people.length, meet.get().news!.you, dialled.at(-1)], [false, 1, 1, `wss://map.example/api/meet/${id}`]);
});

test("a page opened again goes on sharing, from its link or from Meet; another device is asked", async (t) => {
  fresh(t);
  meet.start(), meet.share("Ana", still(5));
  await settle();
  const { id } = meet.get(), mine = store.get("campusfinder.meet")!;
  meet.close(), store.set("campusfinder.meet", mine); // as if the page had just gone
  at = roomHere();
  await at.enter({ send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => null }, "food");
  meet.start();
  assert.deepEqual([meet.get().id, meet.get().sharing, meet.get().ask], [id, true, false]);
  await settle();
  assert.equal(kept()!.people[0].key, JSON.parse(mine).key);
  meet.stop();
  meet.join(id);
  assert.deepEqual([meet.get().sharing, meet.get().ask], [false, true]);
});

test("a link to a meeting that is over says so", async (t) => {
  fresh(t);
  meet.join("AAAAAAAAAAAAAAAAAAAAAA");
  await settle();
  assert.deepEqual([meet.get().ended, meet.get().ask, OVER], ["over", false, 4404]);
  meet.join("");
  assert.equal(meet.get().ended, "over");
});
