import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { carryOver, kept, pageFile, rest, ROOT, shell, stats, type Manifest } from "./files.ts";

const m = (files: Record<string, string>): Manifest => ({ version: "v", files: Object.fromEntries(Object.entries(files).map(([p, h]) => [p, [h, 10, 4]])) });

test("a new build copies unchanged files, fetches changed ones again, drops gone ones", () => {
  const old = m({ "/a.json": "1", "/floors/AB/F1.json": "2", "/gone.json": "3" });
  const now = m({ "/a.json": "1", "/floors/AB/F1.json": "9" });
  assert.deepEqual(carryOver(old, now, ["/a.json", "/floors/AB/F1.json", "/gone.json", "/offline.json"]), { copy: ["/a.json"], refetch: ["/floors/AB/F1.json"] });
});

test("stats count buildings by their floors' file and what is left to download", () => {
  const s = stats(m({ "/bin/AB.bin": "1", "/bin/AB.floors.bin": "1", "/bin/ICT.floors.bin": "1", "/campus.json": "1" }), ["/bin/AB.bin", "/bin/AB.floors.bin", "/campus.json"]);
  assert.deepEqual(s, { buildings: 1, bytes: 30, all: 40, left: 4, todo: ["/bin/ICT.floors.bin"] });
});

test("bake input and debug output stay out, the shell has the page, code and map, and what only an opened building, a search or more graphics needs is saved after it", () => {
  assert.ok(kept("/models/AB/AB.glb") && kept("/campus.json") && kept("/assets/x-1.js"));
  assert.ok(!kept("/AB.json") && !kept("/raster_fit_check/a.png") && !kept("/osm_ground.json"));
  const every = ["/index.html", "/assets/a.js", "/bin/AB.bin", "/bin/ground.bin", "/busy/2271.json", "/doors.json"], asked = ["/bin/AB.floors.bin", "/bin/under.bin", "/props.json", "/needs_manual.json", "/word_vectors.bin", "/assets/draco_decoder-1.wasm"],
    open = ["/floors/AB/F1.json", "/clouds/high.webp", "/bin/kerbs.bin", "/bin/stands.bin", "/assets/bark-1.webp"];
  assert.ok([...asked, ...open].every(kept));
  const all = m(Object.fromEntries([...every, ...asked, ...open].map((p) => [p, ""])));
  assert.deepEqual([shell(all), rest(all)], [every, asked]);
});

test("opening the app is served from the cache, opening a plain page is not", () => {
  assert.ok(kept(pageFile("/")) && kept(pageFile("/index.html")));
  for (const p of ["/buildings/ms/", "/food/", "/robots.txt", "/llms.txt"]) assert.ok(!kept(pageFile(p)), p);
});

test("every root file src fetches is in ROOT, so it is saved for offline", () => {
  const src = new URL("..", import.meta.url).pathname;
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
  const fetched = new Set(files.flatMap((f) => [...readFileSync(src + f, "utf8").matchAll(/fetch\(["`](\/[\w.-]+\.\w+)["`]/g)].map((x) => x[1])));
  fetched.delete("/offline.json");
  fetched.delete("/sw.js"); // asked which build is out (offline.ts): never a saved copy
  assert.ok(fetched.size > 3);
  for (const p of fetched) assert.ok(ROOT.includes(p), `${p} is fetched but not in files.ts ROOT`);
});
