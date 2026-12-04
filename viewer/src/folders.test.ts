// Folder size rule (CLAUDE.md "Folder size"): a folder that keeps growing gets split by concept into subfolders.
// Tests do not count (they sit next to their module). Changing these numbers or names needs the user's OK.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";

const SRC = new URL(".", import.meta.url).pathname;
const SOFT = 12, HARD = 20, MIN = 3, DEPTH = 3;
// catch-all names hide that nothing was categorised: name a folder after what its files are about
const VAGUE = /^(utils?|helpers?|misc|common|shared|lib|core|other|stuff|extras?|more|tmp|temp|new|old|parts?|[a-z]|.*\d)$/i;

const folders: { dir: string; files: string[]; subs: string[] }[] = [];
(function walk(dir: string) {
  const all = readdirSync(dir, { withFileTypes: true });
  const subs = all.filter(e => e.isDirectory()).map(e => e.name);
  folders.push({ dir: relative(SRC, dir) || "src", files: all.filter(e => e.isFile() && !/\.test\.tsx?$/.test(e.name)).map(e => e.name), subs });
  subs.forEach(s => walk(join(dir, s)));
})(SRC);

test("no folder has more than HARD source files", () => {
  for (const f of folders) {
    if (f.files.length > SOFT) console.log(`note: ${f.dir} has ${f.files.length} source files (soft cap ${SOFT}), split it by concept`);
    assert.ok(f.files.length <= HARD, `${f.dir} has ${f.files.length} source files, hard cap ${HARD}`);
  }
});

test("no tiny folders made to dodge the count", () => {
  for (const f of folders.filter(f => f.dir !== "src" && f.files.length))
    assert.ok(f.files.length >= MIN, `${f.dir} has ${f.files.length} source files: fold it back or give it ${MIN}+`);
});

test("no catch-all folder names", () => {
  for (const f of folders) for (const s of f.subs) assert.doesNotMatch(s, VAGUE, `${f.dir}/${s}: name it after its concept`);
});

test("no deep nesting", () => {
  for (const f of folders) assert.ok(f.dir.split("/").length <= DEPTH, `${f.dir} is nested deeper than ${DEPTH}`);
});

test("no barrel files", () => {
  for (const f of folders) assert.ok(!f.files.some(n => /^index\.tsx?$/.test(n)), `${f.dir}/index.ts: import modules directly`);
});
