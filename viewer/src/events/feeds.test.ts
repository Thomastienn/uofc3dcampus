import assert from "node:assert/strict";
import { test } from "node:test";
import { feedAt, FEEDS, refresh, serveEvents, type FeedStore, type Store } from "./feeds.ts";

const memory = (): Store & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, get: async (k) => map.get(k) ?? null, put: async (k, v) => void map.set(k, v) };
};
const NOW = Date.UTC(2026, 11, 11, 18);
const answer = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
const ics = (...days: number[]) => `BEGIN:VCALENDAR\n${days.map((d) => `BEGIN:VEVENT\nSUMMARY:Day ${d}\nDTSTART:202612${d}T190000Z\nDTEND:202612${d}T200000Z\nEND:VEVENT`).join("\n")}\nEND:VCALENDAR`;
const csus = FEEDS.find((f) => f.id === "csus")!, cus = FEEDS.find((f) => f.id === "cus")!;

test("the timer gets to every feed in turn", () => {
  const ran = FEEDS.map((_, i) => feedAt(NOW + i * 600e3).id);
  assert.deepEqual([...ran].sort(), FEEDS.map((f) => f.id).sort());
});

test("a read keeps the events not over, soonest first, and the other feeds", async () => {
  const s = memory();
  await refresh(s, csus, answer(ics(14, 10, 12)), NOW);
  await refresh(s, cus, answer(ics(13)), NOW + 1);
  const all = (await (await serveEvents(s)).json()) as FeedStore;
  assert.deepEqual(all.csus?.events.map((e) => e.title), ["Day 12", "Day 14"]);
  assert.deepEqual([all.cus?.at, all.cus?.events.length, all.csus?.at], [NOW + 1, 1, NOW]);
});

test("a feed that fails or answers with a web page leaves the last events as they were", async () => {
  const s = memory();
  await refresh(s, csus, answer(ics(14)), NOW);
  const before = s.map.get("events");
  await assert.rejects(refresh(s, csus, answer("no", 500), NOW));
  await assert.rejects(refresh(s, csus, answer("<html></html>"), NOW));
  assert.equal(s.map.get("events"), before);
});

test("no store, or nothing in it yet: 503 and never kept by the browser", async () => {
  for (const s of [undefined, memory()]) {
    const r = await serveEvents(s);
    assert.deepEqual([r.status, r.headers.get("Cache-Control"), await r.text()], [503, "no-store", "{}"]);
  }
});
