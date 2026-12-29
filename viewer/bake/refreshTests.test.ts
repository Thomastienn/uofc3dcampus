// scripts/refresh_tests.ts on a small repo of its own: what it bakes and which tests it runs for a file
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { failing, testsOf } from "../../scripts/refresh_tests.ts";

for (const k of Object.keys(process.env)) if (k.startsWith("GIT_")) delete process.env[k];

const bake = (from: string, to: string) => `import { readFileSync, writeFileSync } from "node:fs";
const D = new URL("../../data/", import.meta.url), n = JSON.parse(readFileSync(new URL("${from}", D), "utf8"));
if (n > 9) throw new Error("too many");
writeFileSync(new URL("ran-${to}", D), ""); writeFileSync(new URL("${to}", D), String(Math.min(n, 5)));`;
const reads = (file: string, most: number) => `import { readFileSync } from "node:fs"; import { test } from "node:test";
test("${file} is at most ${most}", () => { if (+readFileSync(new URL("../../data/${file}", import.meta.url), "utf8") > ${most}) throw new Error("no"); });`;

test("bakes what a file feeds and runs the tests that read it or what came of it, and says which fail", (t) => {
  const root = mkdtempSync(join(tmpdir(), "refresh-tests-")), put = (f: string, text: string) => (mkdirSync(dirname(join(root, f)), { recursive: true }), writeFileSync(join(root, f), text));
  t.after(() => rmSync(root, { recursive: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  put(".gitignore", "data/*.txt\ndata/ran-*");
  put("viewer/package.json", JSON.stringify({ scripts: { bake: "node bake/one.ts && node bake/two.ts", models: "node bake/other.ts" } }));
  put("viewer/bake/one.ts", bake("places.json", "one.txt"));
  put("viewer/bake/two.ts", `import { x } from "./deep.ts"; x;`);
  put("viewer/bake/deep.ts", bake("one.txt", "two.txt") + "\nexport const x = 1;");
  put("viewer/bake/other.ts", bake("hours.json", "other.txt"));
  put("viewer/src/places/places.ts", `import p from "../../../data/hours.json" with { type: "json" };\nexport default p;\nfetch("/pass.json");`);
  put("viewer/src/direct.test.ts", reads("places.json", 7));
  put("viewer/src/baked.test.ts", reads("two.txt", 4));
  put("viewer/src/app.test.ts", `import { test } from "node:test";\nimport p from "./places/places.ts";\ntest("hours", () => { if (p > 3) throw new Error("no"); });`);
  put("tests/test_hours.py", `import json, pathlib\ndef test_few(): assert json.loads((pathlib.Path(__file__).parent.parent / "data" / "hours.json").read_text()) < 3\n`);
  put("data/places.json", "4");
  put("data/hours.json", "1");
  const places = () => failing(root, ["data/places.json"]), ran = (f: string) => existsSync(join(root, `data/ran-${f}`));

  assert.deepEqual(testsOf(root, ["places"]), ["viewer/src/direct.test.ts"]); // a module's folder of that name is no data
  assert.deepEqual(testsOf(root, ["hours"]), ["tests/test_hours.py", "viewer/src/app.test.ts"]);
  assert.deepEqual(testsOf(root, ["pass"]), []);
  // the old files are asked about what failed with the new ones, also when their bake changes less
  assert.deepEqual(testsOf(root, ["pass"], ["app.test.ts: hours", "tests/test_hours.py::test_few", "bake.ts: Error"]), ["tests/test_hours.py", "viewer/src/app.test.ts"]);
  assert.deepEqual([places(), ran("one.txt"), ran("two.txt"), ran("other.txt")], [[], true, true, false]);
  put("data/places.json", "8");
  assert.deepEqual(places(), ["baked.test.ts: two.txt is at most 4", "direct.test.ts: places.json is at most 7"]);
  put("data/places.json", "10");
  assert.deepEqual(places().slice(0, 1), ["one.ts: Error: too many"]);
  put("data/hours.json", "4");
  assert.deepEqual(failing(root, ["data/hours.json"]), ["app.test.ts: hours", "tests/test_hours.py::test_few"]);
});
