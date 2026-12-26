import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../booking/worker.ts";
import { noticesDue, refreshNotices, serveNotices } from "./feed.ts";
import type { NoticesFile } from "./list.ts";

const memory = () => {
  const map = new Map<string, string>();
  return { map, get: async (k: string) => map.get(k) ?? null, put: async (k: string, v: string) => void map.set(k, v) };
};
const FILE: NoticesFile = { formatVersion: 1, hours: { updated: "Updated December 2026", fetched: "2026-12-25", buildings: { AD: [{ place: "AD", door: null, regular: "M-F 0600-1900", weekend: "Sat/Sun Secured", holiday: "Secured Dec 25th" }] } },
  sources: [{ id: "students", name: "Current Students", page: "https://www.ucalgary.ca/", read: "2026-12-25", notices: [{ title: "Closure", text: "Closed.", from: "2026-12-24", to: "2027-01-04" }] }] };
const answers = (body: unknown, status = 200) => (async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })) as typeof fetch;

const CLUBS = { read: "2026-12-26", week: "2026-09", page: "https://su.ucalgary.ca/", clubs: [{ name: "Chess Club", seen: "2026-09" }] };

test("a copy is served, and one that fails, is too big or has another shape leaves the last", async () => {
  const s = memory();
  assert.equal((await serveNotices(s)).status, 503);
  assert.equal((await serveNotices(undefined)).status, 503);
  await refreshNotices(s, answers({ ...FILE, clubs: CLUBS }));
  assert.deepEqual((await (await serveNotices(s)).json()).clubs, CLUBS);
  await refreshNotices(s, answers(FILE));
  const first = await (await serveNotices(s)).json();
  assert.deepEqual(first, FILE);
  const [src] = FILE.sources;
  for (const bad of [answers("", 404), answers("<html>"), answers("null"), answers({ ...FILE, pad: "x".repeat(600_000) }), answers({ ...FILE, formatVersion: 2 }), answers({ ...FILE, hours: { ...FILE.hours, buildings: {} } }),
    answers({ ...FILE, hours: undefined }), answers({ ...FILE, clubs: { ...CLUBS, page: "javascript:alert(1)" } }), answers({ ...FILE, clubs: { ...CLUBS, clubs: [{ name: "No month" }] } }), answers({ ...FILE, hours: { ...FILE.hours, buildings: { AD: [{ place: "AD" }] } } }), answers({ ...FILE, sources: undefined }),
    answers({ ...FILE, sources: [{ ...src, page: "javascript:alert(1)" }] }), answers({ ...FILE, sources: [{ ...src, notices: [{ title: "No dates", text: "" }] }] })])
    await assert.rejects(refreshNotices(s, bad));
  assert.deepEqual(await (await serveNotices(s)).json(), first);
});

test("the Worker's timer copies the notices once an hour, whether or not that run's page answers", async () => {
  const start = Date.UTC(2030, 7, 1), due = Array.from({ length: 144 }, (_, i) => start + i * 600e3).filter(noticesDue);
  assert.equal(due.length, 24);
  const s = memory(), real = globalThis.fetch;
  globalThis.fetch = (async (u: string) => (String(u).includes("/data/notices/") ? Response.json(FILE) : new Response("", { status: 503 }))) as typeof fetch;
  try { await assert.rejects(worker.scheduled({ scheduledTime: due[0] }, { EVENTS: s })); }
  finally { globalThis.fetch = real; }
  assert.deepEqual(await (await worker.fetch(new Request("https://x.test/api/notices"), { EVENTS: s })).json(), FILE);
});
