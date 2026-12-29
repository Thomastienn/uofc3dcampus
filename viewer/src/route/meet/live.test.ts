// This phone against a real room, over a stand-in for the browser's WebSocket.
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { Socket } from "./room/room.ts";
import { roomHere } from "./room/roomHere.ts";
import { OVER, type News } from "./room/talk.ts";

const store = new Map<string, string>(), tab = new Map<string, string>(), events = new EventTarget();
let at = roomHere(), dialled: string[] = [], down = false, line: { drop(): void } | null = null;
class Wire {
  readyState = 0;
  onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void;
  private kept: unknown = null;
  private at = at;
  private there: Socket = { send: (data) => this.readyState === 1 && this.onmessage?.({ data }), close: (code = 1005) => this.end(code), serializeAttachment: (v) => void (this.kept = v), deserializeAttachment: () => this.kept };
  constructor(url: string) {
    dialled.push(url);
    line = { drop: () => (void this.at.leave(this.there), this.end(1006)) };
    queueMicrotask(() => {
      if (down) return this.end(1006);
      this.readyState = 1;
      void this.at.enter(this.there, url.includes("new=food") ? "food" : null).then(() => this.readyState === 1 && this.onopen?.());
    });
  }
  send(s: string) { void this.at.room.webSocketMessage(this.there, s); }
  close() { if (this.readyState < 2) void this.at.leave(this.there), this.end(1000); }
  private end(code: number) { if (this.readyState < 3) (this.readyState = 3), this.onclose?.({ code }); }
}
Object.assign(globalThis, {
  sessionStorage: { getItem: (k: string) => tab.get(k) ?? null, setItem: (k: string, v: string) => tab.set(k, v) },
  WebSocket: Wire, location: { origin: "https://map.example" }, localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  document: Object.assign(events, { hidden: false }), addEventListener: () => {}, removeEventListener: () => {},
});
const { meet } = await import("./live.ts"), { left } = await import("./share.ts");
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
const still = (x: number) => ({ x, z: 0, floor: null, still: true });
const kept = () => JSON.parse(at.kept.get("room") ?? "null") as (News & { people: { key: string }[] }) | null;
/** A test with a room, a clock and a device of its own; Meet is closed before they go. */
const live = (name: string, f: (t: TestContext) => Promise<void>) => test(name, async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: 1_800_000_000_000 });
  store.clear(), tab.clear();
  (at = roomHere()), (dialled = []), (down = false);
  await f(t);
  meet.close();
  await settle();
});

live("nothing goes out before the user shares; then one link holds them", async () => {
  meet.start();
  assert.deepEqual([meet.get().ask, meet.get().id, dialled.length], [true, "", 0]);
  meet.share("Ana", still(5));
  await settle();
  const { news, id, sharing } = meet.get();
  assert.deepEqual([news!.you, news!.people[0].name, sharing, dialled], [1, "Ana", true, [`wss://map.example/api/meet/${id}?new=food`]]);
});

live("stopping takes the user out and lets them watch; closing ends it for them", async (t) => {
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

live("the phone's position is needed from the user's tap until they stop, and never for a place picked by hand", async () => {
  meet.start();
  assert.ok(!meet.tracking());
  meet.share("Ana");
  assert.ok(meet.tracking());
  await settle();
  meet.stop();
  assert.ok(!meet.tracking());
  meet.share("Ana", still(5));
  assert.ok(!meet.tracking());
});

live("a dropped line is dialled again, and the user is the same person", async (t) => {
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

for (const [how, end] of [["stopping", () => meet.stop()], ["closing Meet", () => meet.close()]] as const) live(`${how} while the line is down still takes the user out once it is back`, async (t) => {
  meet.start(), meet.share("Ana", still(5));
  await settle();
  await at.enter({ send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => null }, null); // a friend, so the room goes on
  (down = true), line!.drop();
  end();
  assert.deepEqual([kept()!.people.length, meet.get().leaving], [1, meet.get().on]);
  down = false;
  t.mock.timers.tick(1000);
  await settle();
  assert.deepEqual([kept()!.people, meet.get().leaving], [[], false]);
});

live("stopping, sharing again and stopping, all while the line is down, leaves nobody behind", async (t) => {
  meet.start(), meet.share("Ana", still(5));
  await settle();
  await at.enter({ send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => null }, null);
  (down = true), line!.drop();
  meet.stop(), meet.share("Ana", still(6)), meet.stop();
  down = false;
  t.mock.timers.tick(1000);
  await settle();
  assert.deepEqual([kept()!.people, meet.get().leaving], [[], false]);
});

live("another tab of the same person closes Meet: this one, which shares, stays in", async () => {
  meet.start(), meet.share("Ana", still(5));
  await settle();
  const tab: Socket = { send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => null };
  await at.enter(tab, null);
  await at.room.webSocketMessage(tab, JSON.stringify({ t: "out", key: kept()!.people[0].key }));
  await settle();
  assert.deepEqual([kept()!.people.length, meet.get().sharing, meet.get().news!.you], [1, true, 1]);
});

live("a reloaded page goes on sharing; a new tab asks first, as the same person", async () => {
  meet.start(), meet.share("Ana", still(5));
  await settle();
  const { id } = meet.get(), mine = store.get("campusfinder.meet")!, { key } = JSON.parse(mine);
  const gone = () => { meet.close(), store.set("campusfinder.meet", mine), (at = roomHere()); return at.enter({ send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => null }, "food"); };
  await gone();
  tab.set("campusfinder.meet", id);
  assert.equal(left(), id);
  meet.start();
  assert.deepEqual([meet.get().id, meet.get().sharing, meet.get().ask], [id, true, false]);
  await settle();
  assert.equal(kept()!.people[0].key, key);
  await gone();
  tab.clear();
  meet.start();
  await settle();
  assert.deepEqual([meet.get().id, meet.get().sharing, meet.get().ask, kept()!.people], [id, false, true, []]);
  meet.share("Ana", still(6));
  await settle();
  assert.equal(kept()!.people[0].key, key);
});

live("a link to a meeting that is over says so", async () => {
  meet.join("AAAAAAAAAAAAAAAAAAAAAA");
  await settle();
  assert.deepEqual([meet.get().ended, meet.get().ask, OVER], ["over", false, 4404]);
  meet.join("");
  assert.equal(meet.get().ended, "over");
});
