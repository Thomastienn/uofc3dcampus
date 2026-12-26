import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { deleteOld, missedWords, oldDue, receiveMissed, sendMissed } from "./missed.ts";
import worker from "../booking/worker.ts";
import type { Db } from "./receive.ts";

const ORIGIN = "https://campus.example", NOW = "2026-12-26 15:00:00";

/** D1 as a real SQLite database in memory. */
function d1() {
  const sql = new DatabaseSync(":memory:");
  const db: Db = {
    prepare: (q) => ({ bind: (...v) => () => sql.prepare(q).run(...v) }),
    batch: async (s) => (s as (() => unknown)[]).map((run) => run()),
  };
  return { db, rows: () => sql.prepare("SELECT * FROM missed ORDER BY day, q").all().map((r) => ({ ...r })) };
}
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/missed`, { method: "POST", headers: { Origin: ORIGIN, "User-Agent": "test", "CF-Connecting-IP": "192.0.2.1", ...headers }, body: JSON.stringify(body) });

/** Somebody's own data: an email, phone numbers, a student number. */
const OWN = ["ann.lee@ucalgary.ca", "403 220 5110", "(403) 220-5110", "403.220.5110", "30012345", `${"a".repeat(60)} ann@ucalgary.ca`];

test("a text is kept lower case, with single spaces, cut to 60", () => {
  assert.equal(missedWords("  Quiet   PLACE to\tnap "), "quiet place to nap");
  assert.equal(missedWords("a".repeat(100)), "a".repeat(60));
  assert.equal(missedWords(`${"a".repeat(59)} b`), "a".repeat(59));
  for (const q of ["cpsc 2310", "ms 211"]) assert.equal(missedWords(q), q);
  for (const q of ["", "  ", null, undefined, 5, { q: "nap" }]) assert.equal(missedWords(q), null);
});

test("the same text twice on a day is one row, with nothing but the text, the day and the count", async () => {
  const { db, rows } = d1();
  assert.equal((await receiveMissed(post({ q: "Nap pods" }), db, undefined, NOW)).status, 200);
  assert.equal((await receiveMissed(post({ q: " nap  pods" }), db, undefined, NOW)).status, 200);
  assert.deepEqual(rows(), [{ q: "nap pods", day: "2026-12-26", n: 2 }]);
  await receiveMissed(post({ q: "nap pods" }), db, undefined, "2026-12-27 00:00:01");
  assert.deepEqual(rows().map((r) => [r.day, r.n]), [["2026-12-26", 2], ["2026-12-27", 1]]);
});

test("a row past 90 days goes at the next write", async () => {
  const { db, rows } = d1();
  await receiveMissed(post({ q: "old" }), db, undefined, "2026-09-26 12:00:00");
  await receiveMissed(post({ q: "still in" }), db, undefined, "2026-09-27 12:00:00");
  assert.equal(rows().length, 2);
  await receiveMissed(post({ q: "new" }), db, undefined, NOW);
  assert.deepEqual(rows().map((r) => r.q), ["still in", "new"]);
});

test("the timer deletes them once a day too, with no new search, and before the first one", async (t) => {
  const { db, rows } = d1();
  await deleteOld(db, NOW);
  await receiveMissed(post({ q: "old" }), db, undefined, "2026-09-26 12:00:00");
  await receiveMissed(post({ q: "still in" }), db, undefined, "2026-09-27 12:00:00");
  await deleteOld(db, NOW);
  assert.deepEqual(rows().map((r) => r.q), ["still in"]);
  const midnight = Date.UTC(2026, 11, 26), runs = Array.from({ length: 144 }, (_, i) => midnight + i * 600e3);
  assert.equal(runs.filter(oldDue).length, 1);
  const { db: live, rows: left } = d1();
  await receiveMissed(post({ q: "years ago" }), live, undefined, "2020-01-01 12:00:00");
  t.mock.method(globalThis, "fetch", () => Promise.reject(new TypeError("offline")));
  await assert.rejects(worker.scheduled({ scheduledTime: runs.find(oldDue)! }, { REPORTS: live, EVENTS: { get: () => Promise.reject(new Error("down")) } as never }), "a feed that fails does not stop it");
  assert.deepEqual(left(), []);
});

test("an email, a phone number and a student number are neither sent nor kept", async (t) => {
  const net = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  const { db, rows } = d1();
  await receiveMissed(post({ q: "nap pods" }), db, undefined, NOW);
  for (const q of OWN) {
    assert.equal(missedWords(q), null, q);
    sendMissed(q);
    assert.equal((await receiveMissed(post({ q }), db, undefined, NOW)).status, 400, q);
  }
  assert.equal((await receiveMissed(post(null), db, undefined, NOW)).status, 400);
  assert.equal(net.mock.callCount(), 0);
  assert.equal(rows().length, 1);
});

test("only this site's pages may send, not without end, and never out of the reports' allowance", async () => {
  const { db } = d1(), keys: string[] = [];
  const limit = (success: boolean) => ({ limit: async ({ key }: { key: string }) => (keys.push(key), { success }) });
  assert.equal((await receiveMissed(post({ q: "nap" }, { Origin: "https://evil.example" }), db)).status, 403);
  assert.equal((await receiveMissed(new Request(`${ORIGIN}/api/missed`), db)).status, 404);
  assert.equal((await receiveMissed(post({ q: "nap" }), db, limit(false))).status, 429);
  assert.equal((await receiveMissed(post({ q: "nap" }), db, limit(true))).status, 200);
  assert.deepEqual(keys, ["missed 192.0.2.1", "missed 192.0.2.1"]);
});

test("a database that fails says so", async () => {
  assert.equal((await receiveMissed(post({ q: "nap" }), { ...d1().db, batch: () => Promise.reject(new Error("full")) })).status, 502);
  assert.equal((await receiveMissed(post({ q: "nap" }))).status, 503);
});

test("the page sends a text once, and a failure is silent", async (t) => {
  const net = t.mock.method(globalThis, "fetch", () => Promise.reject(new TypeError("offline")));
  sendMissed("Sleep pods");
  sendMissed(" sleep  pods ");
  await new Promise((r) => setImmediate(r)); // an unhandled rejection would fail the test
  assert.equal(net.mock.callCount(), 1);
  const [url, init] = net.mock.calls[0].arguments;
  assert.equal(url, "/api/missed");
  assert.equal(init?.body, '{"q":"sleep pods"}');
  assert.equal(init?.keepalive, true);
});
