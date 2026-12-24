import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { checkReport, receive, TEXT_MAX, type Db } from "./receive.ts";

const ORIGIN = "https://campus.example", ID = "0b0e8a52-54a5-4a3c-9d8e-0f7f3a1c2b4d";
const REPORT = { id: ID, kind: "info", text: "", about: "MS 211", link: "?place=MS+211", device: "390x844" };

/** D1 as a real SQLite database in memory. */
function d1() {
  const sql = new DatabaseSync(":memory:");
  const db: Db = {
    prepare: (q) => ({ bind: (...v) => () => sql.prepare(q).run(...v) }),
    batch: async (s) => (s as (() => unknown)[]).map((run) => run()),
  };
  return { db, rows: () => sql.prepare("SELECT * FROM reports").all() as Record<string, string>[] };
}
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/report`, { method: "POST", headers: { Origin: ORIGIN, "User-Agent": "test", ...headers }, body: JSON.stringify(body) });

test("a tap is kept at once, and words added later join the same report", async () => {
  const { db, rows } = d1();
  assert.equal((await receive(post(REPORT), db)).status, 200);
  assert.equal((await receive(post({ ...REPORT, text: "Closes at 5" }), db)).status, 200);
  assert.equal(rows().length, 1);
  const { at, ...row } = rows()[0];
  assert.deepEqual({ ...row }, { ...REPORT, text: "Closes at 5", browser: "test" });
  assert.ok(Date.parse(at));
});

test("only this site's pages may report, and not without end", async () => {
  const { db } = d1();
  assert.equal((await receive(post(REPORT, { Origin: "https://evil.example" }), db)).status, 403);
  assert.equal((await receive(post(REPORT), db, { limit: async () => ({ success: false }) })).status, 429);
  assert.equal((await receive(new Request(`${ORIGIN}/api/report`), db)).status, 404);
});

test("what is no report is refused, and a long one is cut", async () => {
  assert.equal((await receive(post(null), d1().db)).status, 400);
  assert.equal(checkReport({ ...REPORT, id: "x" }), null);
  assert.equal(checkReport({ ...REPORT, kind: "spam" }), null);
  assert.equal(checkReport({ ...REPORT, kind: "idea", text: " " }), null);
  assert.equal(checkReport({ ...REPORT, text: "a".repeat(5000) })!.text.length, TEXT_MAX);
});

test("a database that fails says so", async () => {
  const { db } = d1();
  assert.equal((await receive(post(REPORT), { ...db, batch: () => Promise.reject(new Error("full")) })).status, 502);
  assert.equal((await receive(post(REPORT))).status, 503);
});
