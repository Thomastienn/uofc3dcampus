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

test("the clubs' portal is one request, for what is not over at the time of reading", async () => {
  const s = memory(), asked: URL[] = [], hub = JSON.stringify({ value: [{ id: "1", name: "Chess", startsOn: "2026-12-12T00:00:00+00:00", endsOn: "2026-12-12T02:00:00+00:00", status: "Approved", visibility: "Public" }] });
  await refresh(s, FEEDS.find((f) => f.id === "portal")!, (async (u: string) => (asked.push(new URL(u)), new Response(hub))) as unknown as typeof fetch, NOW);
  assert.deepEqual(asked.map((u) => [u.searchParams.get("endsAfter"), u.searchParams.get("take")]), [["2026-12-11T18:00:00.000Z", "500"]]);
  assert.deepEqual(((await (await serveEvents(s)).json()) as FeedStore).portal!.events.map((e) => [e.title, e.host]), [["Chess", "UCalgary student club"]]);
});

test("the Dinos keep only games in Calgary, not away ones, with results and the city taken off", async () => {
  const ev = (title: string, place: string) => `BEGIN:VEVENT\nSUMMARY:${title}\nLOCATION:${place}\nDTSTART:20261219T010000Z\nDTEND:20261219T030000Z\nURL:https://godinos.com/calendar.aspx?game_id=1&amp;sport_id=2\nEND:VEVENT`;
  const body = `BEGIN:VCALENDAR\n${[
    ev("[W] University of Calgary Women's Basketball vs UBC", "Calgary, Jack Simpson Gym"),
    ev("University of Calgary Men's Volleyball at Saskatchewan", "Saskatoon\\, Sask."),
    ev("University of Calgary Men's Hockey at Mount Royal", "Calgary"),
    ev("University of Calgary Women's Hockey vs Mount Royal", "Calgary"),
    ev("University of Calgary Women's Hockey vs MacEwan", "Calgary, Father David Bauer Arena"),
    ev("University of Calgary Men's Basketball vs Canada West Play-in", "TBD"),
  ].join("\n")}\nEND:VCALENDAR`;
  const s = memory();
  await refresh(s, FEEDS.find((f) => f.id === "dinos")!, answer(body), NOW);
  const got = ((await (await serveEvents(s)).json()) as FeedStore).dinos!.events;
  assert.deepEqual(got.map((e) => [e.title, e.place, e.tags]), [
    ["Dinos Women's Basketball vs UBC", "Jack Simpson Gym", []],
    ["Dinos Women's Hockey vs Mount Royal", "", []],
    ["Dinos Women's Hockey vs MacEwan", "Father David Bauer Arena", ["Off-Campus"]],
  ]);
  assert.equal(got[0].url, "https://godinos.com/calendar.aspx?game_id=1&sport_id=2");
});

test("a show begun within 2 hours is kept though its end is not given, and a page that changed keeps the last shows", async () => {
  const arts = FEEDS.find((f) => f.id === "arts")!, s = memory();
  const page = (...lines: string[]) => `<h1>Arts 2026-27 Season</h1>${lines.map((l) => `<h4>SHOW</h4><p><strong>${l}</strong></p>`).join("")}`;
  // NOW is noon in Calgary
  await refresh(s, arts, answer(page("DECEMBER 11 • 9:59 AM", "DECEMBER 11 • 10:30 AM", "DECEMBER 11", "DECEMBER 11 • REEVE THEATRE", "DECEMBER 10 • REEVE THEATRE")), NOW);
  const got = ((await (await serveEvents(s)).json()) as FeedStore).arts!.events;
  assert.deepEqual(got.map((e) => [new Date(e.start).toISOString().slice(0, 16), e.missing]), [["2026-12-11T06:00", "time"], ["2026-12-11T16:30", "end"]]);
  const before = s.map.get("events");
  await assert.rejects(refresh(s, arts, answer("<h1>Arts 2026-27 Season</h1><p>Coming soon</p>"), NOW));
  assert.equal(s.map.get("events"), before);
});

test("no store, or nothing in it yet: 503 and never kept by the browser", async () => {
  for (const s of [undefined, memory()]) {
    const r = await serveEvents(s);
    assert.deepEqual([r.status, r.headers.get("Cache-Control"), await r.text()], [503, "no-store", "{}"]);
  }
});
