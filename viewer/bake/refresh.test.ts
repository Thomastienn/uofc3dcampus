// scripts/refresh.ts in a small git repo of its own, with commands that do what sources do: work, fail, hang, come back short.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { refresh, type Line } from "../../scripts/refresh.ts";
import { lost } from "../../scripts/refresh_check.ts";
import { SOURCES, type Derived, type Source } from "./due.ts";

// a git hook runs the tests with these set: they would point git at the real repo
for (const k of Object.keys(process.env)) if (k.startsWith("GIT_")) delete process.env[k];

const TODAY = "2027-03-01";
const file = (fetched: string, rows: number, note = "") => JSON.stringify({ formatVersion: 1, fetched, note, rows: Array.from({ length: rows }, (_, id) => ({ id })) });
/** node cmd.mjs <what> <file>: what a fetcher may do. */
const COMMAND = `import { readFileSync, writeFileSync, appendFileSync, rmSync } from "node:fs";
const [what, name] = process.argv.slice(2), path = "data/" + name + ".json";
appendFileSync("log", what + " " + name + "\\n");
const put = (rows, more = {}) => writeFileSync(path, JSON.stringify({ formatVersion: 1, fetched: "${TODAY}", note: "new", rows: Array.from({ length: rows }, (_, id) => ({ id })), ...more }));
if (what === "ok") put(30);
if (what === "short") put(10);
if (what === "note") { put(30); console.log("read 30\\nNOTE: no such place: Hall 9"); }
if (what === "version") put(30, { formatVersion: 2 });
if (what === "text") writeFileSync(path, "<html>down for maintenance");
if (what === "gone") rmSync(path);
if (what === "stray") { put(30); writeFileSync("data/other.json", "{}"); }
if (what === "fail") { put(30); writeFileSync("data/new.json", "{}"); console.error("Traceback\\nValueError: down"); process.exit(1); }
if (what === "hang") { put(30); setInterval(() => {}, 1000); }
if (what === "build") { if (readFileSync("data/a.json", "utf8").includes("new") && name === "bad") throw new Error("cannot build"); put(30); }
`;
const source = (id: string, what: string, more: Partial<Source> = {}): Source => ({ id, group: "daily", files: [`${id}.json`], days: 7, run: [`node cmd.mjs ${what} ${id}`], minutes: 1, ...more });

function repo(t: TestContext, files: string[]) {
  const root = mkdtempSync(join(tmpdir(), "refresh-"));
  t.after(() => rmSync(root, { recursive: true }));
  const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: root, encoding: "utf8" });
  mkdirSync(join(root, "data"));
  writeFileSync(join(root, "cmd.mjs"), COMMAND);
  for (const f of files) writeFileSync(join(root, `data/${f}.json`), file("2027-02-20", 30));
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "start", "--no-verify");
  const run = (table: Source[], more: { derived?: Derived[]; only?: string[]; failing?: (files: string[]) => string[] } = {}) => refresh({ root, table, derived: [], failing: () => [], group: "daily", today: TODAY, ...more }).sources;
  return { root, git, run, read: (f: string) => readFileSync(join(root, `data/${f}.json`), "utf8"), log: () => readFileSync(join(root, "log"), "utf8").trim().split("\n") };
}
const say = (lines: Line[]) => lines.map((l) => `${l.id} ${l.status}`).join(", ");

test("what is made from our own files is made on every run, may shrink, and is late as soon as it fails", (t) => {
  const { run, read } = repo(t, ["short", "fail", "a"]), was = read("fail"), own = { days: 0, own: true } as const;
  const table = [source("short", "short", own), source("fail", "fail", own), source("a", "ok")];
  assert.deepEqual(run(table).map((l) => [l.id, l.status, l.late]), [["short", "refreshed", false], ["fail", "failed", true], ["a", "refreshed", false]]);
  assert.equal(JSON.parse(read("short")).rows.length, 10);
  assert.equal(read("fail"), was);
  assert.deepEqual(run(table).map((l) => `${l.id} ${l.status}`), ["short unchanged", "fail failed", "a unchanged"]);
});

test("a source that fails, hangs or comes back wrong is put back, and the next ones still run", (t) => {
  const bad = ["fail", "hang", "short", "version", "text", "gone", "stray"], { root, git, run, read } = repo(t, [...bad, "ok"]), was = read("fail");
  const lines = run([...bad.map((b) => source(b, b, b === "hang" ? { minutes: 0.01 } : {})), source("ok", "ok")]);
  assert.equal(say(lines), [...bad.map((b) => `${b} failed`), "ok refreshed"].join(", "));
  assert.deepEqual(lines.map((l) => l.why.replace(/^node cmd.mjs \w+ \w+: /, "")), ["ValueError: down", "not done after 0.01 minutes", "data/short.json: rows fell from 30 to 10", "data/version.json: its formatVersion went from 1 to 2",
    lines[4].why, "data/gone.json is gone", "wrote data/other.json, which is none of its files (viewer/bake/due.ts)", "read 9 days ago, limit 7"]);
  assert.match(lines[4].why, /data\/text\.json is no JSON/);
  for (const b of bad) assert.equal(read(b), was, b);
  assert.deepEqual([existsSync(join(root, "data/new.json")), existsSync(join(root, "data/other.json"))], [false, false]);
  assert.equal(git("diff", "--cached", "--name-only"), "data/ok.json\n"); // staged whole, nothing else left behind
  assert.equal(git("diff", "--name-only"), "");
  assert.deepEqual([lines[0].age, lines.at(-1)!.age], [9, 0]);
});

test("what a script notes is on its source's line of the report, and on no other", (t) => {
  const { run } = repo(t, ["note", "ok"]);
  assert.deepEqual(run([source("note", "note"), source("ok", "ok")]).map((l) => l.notes), [["no such place: Hall 9"], undefined]);
});

test("a second run does nothing, and one after a stop halfway ends as if there had been none", (t) => {
  const { root, git, run, read, log } = repo(t, ["a", "b"]), table = [source("a", "ok"), source("b", "ok")];
  run([table[0]]);
  // stopped while b was written: the mark of a run is still there
  writeFileSync(join(root, "data/b.json"), "{ half");
  writeFileSync(join(root, ".git/refresh-running"), "b");
  assert.equal(say(run(table)), "a unchanged, b refreshed");
  const ended = git("diff", "--cached");
  assert.deepEqual([JSON.parse(read("b")).fetched, log()], [TODAY, ["ok a", "ok b"]]);
  assert.equal(say(run(table)), "a unchanged, b unchanged");
  assert.deepEqual([git("diff", "--cached"), log().length], [ended, 2]);
});

test("someone's own unstaged work in data/ stops the run before it starts", (t) => {
  const { root, run, read } = repo(t, ["a"]);
  writeFileSync(join(root, "data/a.json"), "mine");
  assert.throws(() => run([source("a", "ok")]), /data\/a\.json/);
  assert.equal(read("a"), "mine");
});

test("after a stop, only what the source that was running writes is undone; any other work stops the run", (t) => {
  const { root, run, read } = repo(t, ["a", "b", "built", "hand"]), was = read("b"), table = [source("a", "ok"), source("b", "ok")];
  const derived: Derived[] = [{ id: "built", from: ["b.json"], files: ["built.json"], run: "node cmd.mjs build built" }];
  for (const f of ["a", "b", "built", "hand"]) writeFileSync(join(root, `data/${f}.json`), "mine");
  writeFileSync(join(root, ".git/refresh-running"), "b");
  assert.throws(() => run(table, { derived }), /undo these first.*: data\/a\.json, data\/hand\.json$/);
  assert.deepEqual(["a", "b", "built", "hand"].map((f) => read(f) === "mine"), [true, false, false, true]);
  assert.equal(read("b"), was);
  assert.throws(() => run(table), /data\/a\.json, data\/hand\.json$/); // and again
});

test("the source a run is stopped at is the one its mark names", (t) => {
  const { root, run } = repo(t, ["a", "b"]), mark = join(root, ".git/refresh-running"), seen: string[] = [];
  run([source("a", "ok"), source("b", "ok")], { failing: () => (seen.push(readFileSync(mark, "utf8")), []) });
  assert.deepEqual([seen, existsSync(mark)], [["a", "b"], false]);
});

test("a source whose new files fail a test that passed before is put back, with the test's name; the others go on", (t) => {
  const { git, run, read } = repo(t, ["a", "b"]), was = read("a"), asked: string[][] = [];
  const isNew = (f: string) => read(f).includes("new");
  const lines = run([source("a", "ok"), source("b", "ok")], { failing: (files) => (asked.push(files), ["old.test.ts: broken all along", ...(isNew("a") ? ["busy.test.ts: whole days"] : [])]) });
  assert.equal(say(lines), "a failed, b refreshed");
  assert.equal(lines[0].why, "with its new files a test fails, busy.test.ts: whole days");
  assert.deepEqual([read("a") === was, isNew("b"), git("diff", "--cached", "--name-only")], [true, true, "data/b.json\n"]);
  // b: as it is, as it was, and as it is again, so that what is baked is from the new files
  assert.deepEqual(asked, [["data/a.json"], ["data/a.json"], ["data/b.json"], ["data/b.json"], ["data/b.json"]]);
});

test("a part that was never read is late as soon as reading it fails, not when it works", (t) => {
  const { run } = repo(t, ["a", "b", "c"]), reads = () => [{ of: "Winter", read: "2027-02-28" }, { of: "Spring" }];
  const table = [source("a", "fail", { reads }), source("b", "ok", { reads }), source("c", "fail")];
  assert.deepEqual(run(table).map((l) => [l.id, l.status, l.late]), [["a", "failed", true], ["b", "refreshed", false], ["c", "failed", false]]);
});

test("a build that depends on a source runs when it changed, and takes it back when it breaks", (t) => {
  const { run, read, log } = repo(t, ["a", "b", "bad", "good", "last"]), was = read("a");
  const build = (id: string, from: string[]): Derived => ({ id, from, files: [`${id}.json`], run: `node cmd.mjs build ${id}` });
  const derived = [build("good", ["a.json", "b.json"]), build("last", ["good.json"]), build("bad", ["a.json"])];
  const lines = run([source("a", "ok"), source("b", "ok")], { derived });
  assert.equal(say(lines), "a failed, b refreshed");
  assert.match(lines[0].why, /build bad: Error: cannot build$/);
  assert.equal(read("a"), was);
  assert.deepEqual(log(), ["ok a", "build good", "build last", "build bad", "ok b", "build good", "build last"]);
  assert.equal(JSON.parse(read("last")).fetched, TODAY);
});

test("by name a source runs before its day, with what it needs; it does not run when that failed", (t) => {
  const { run, log } = repo(t, ["a", "b", "c"]), fresh = { days: 99 };
  assert.equal(say(run([source("a", "ok", fresh), source("b", "ok", { ...fresh, needs: ["a"] }), source("c", "ok", fresh)], { only: ["b"] })), "a refreshed, b refreshed");
  assert.equal(say(run([source("a", "fail", fresh), source("b", "ok", { ...fresh, needs: ["a"] })], { only: ["b"] })), "a failed, b failed");
  assert.deepEqual(log(), ["ok a", "ok b", "fail a"]);
  assert.throws(() => run([source("a", "ok")], { only: ["x"] }), /no source x/);
});

test("a field that goes blank in many rows is a loss, one that few had or that got a new name is not", () => {
  const rows = (n: number, more: (i: number) => object) => ({ x: Array.from({ length: n }, (_, id) => ({ id, ...more(id) })) });
  const check = (a: unknown, b: unknown, may = {}) => lost(a, b, "2027-01-15", may), full = rows(100, () => ({ enrolled: 5 }));
  for (const blank of [null, "", []]) assert.equal(check(full, rows(100, () => ({ enrolled: blank }))), "x[].enrolled is filled in 0% of the rows, it was in 100%");
  assert.match(check(full, rows(100, () => ({})))!, /enrolled is filled in 0%/);
  assert.equal(check(full, rows(100, (i) => ({ enrolled: i % 2 ? 0 : false }))), undefined);
  assert.equal(check(full, rows(100, (i) => ({ enrolled: i < 70 ? 5 : null }))), undefined);
  assert.match(check(full, rows(100, (i) => ({ enrolled: i < 69 ? 5 : null })))!, /filled in 69%/);
  assert.equal(check(rows(100, (i) => ({ note: i < 9 ? "n" : "" })), rows(100, () => ({ note: "" }))), undefined);
  assert.equal(check(rows(19, () => ({ a: 1 })), rows(19, () => ({ a: null }))), undefined);
  assert.equal(check(rows(40, () => ({ "Easter Weekend Hours": "Closed" })), rows(40, () => ({ "Holiday Hours": "Closed" }))), undefined);
  assert.match(check(rows(40, () => ({ a: 1 })), rows(40, () => ({ a: null, b: 1 })))!, /\.a is filled in 0%/);
  for (const may of [{ mayEmpty: ["enrolled"] }, { mayShrink: ["enrolled"] }, { mayShrink: ["x"] }]) assert.equal(check(full, rows(100, () => ({ enrolled: null })), may), undefined);
  const map = (v: unknown) => Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k${i}`, { at: v }]));
  assert.match(check(map("a"), map(""))!, /^the file\.\*\.at|^\.\*\.at/);
});

test("what a file may lose: rows of a past term that are gone altogether, lists the table lets go, numbers", () => {
  const rows = (term: string, n: number) => Array.from({ length: n }, () => ({ term, url: "u" }));
  const check = (a: unknown, b: unknown, may = {}) => lost(a, b, "2027-01-15", may);
  assert.equal(check({ x: [...rows("Winter 2025", 50), ...rows("Winter 2027", 30)] }, { x: rows("Winter 2027", 25) }), undefined);
  assert.match(check({ x: [...rows("Winter 2025", 50), ...rows("Winter 2027", 30)] }, { x: [...rows("Winter 2025", 9), ...rows("Winter 2027", 30)] })!, /^x fell from 80 to 39/);
  assert.match(check({ x: rows("Winter 2027", 50) }, { x: rows("Fall 2026", 9) })!, /^x fell from 50/);
  assert.match(check({ x: [1, 2].map(() => ({ y: rows("", 15) })) }, { x: [1, 2].map(() => ({ y: rows("", 5) })) })!, /^x\[\]\.y fell from 30 to 10/);
  assert.match(check({ x: ["a"] }, { x: [] })!, /^x is empty/);
  assert.equal(check({ x: ["a"] }, { x: [] }, { mayEmpty: ["x"] }), undefined);
  assert.equal(check({ x: rows("", 50) }, { x: rows("", 5) }, { mayShrink: ["x"] }), undefined);
  assert.match(check({ x: rows("", 50) }, { x: [] }, { mayShrink: ["x"] })!, /^x is empty/);
  assert.equal(check({ x: Array(90).fill(1) }, { x: [1] }), undefined);
  const map = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, { of: ["a"] }]));
  assert.equal(check(map(19), map(21)), undefined);
  assert.match(check(map(30), map(12))!, /^the file fell from 30 to 12/);
});

test("the next term's PASS schedule may come beside the one held, and that one may go", () => {
  const of = (term: string, n: number) => ({ term, credits: [{ url: "u" }], sessions: Array.from({ length: n }, () => ({ only: "LEC 01", printed: ["a", "b", "c", "d"] })) });
  const file = (...schedules: object[]) => ({ formatVersion: 2, schedules }), fall = of("Fall 2026", 83), winter = of("Winter 2027", 40);
  const check = (a: unknown, b: unknown) => lost(a, b, "2026-12-19", SOURCES.find((s) => s.id === "pass"));
  assert.equal(check(file(fall), file(fall, winter)), undefined);
  assert.equal(check(file(fall, winter), file(winter)), undefined);
  assert.match(check(file(fall, winter), file())!, /^schedules is empty/);
});
