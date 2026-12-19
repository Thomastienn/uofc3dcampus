// The map's chunk (main.ts and what it imports) must not import the overlay's libraries: one such import puts React and
// Astryx (a third of the chunk, Dec 2026) in front of the first frame. The overlay is `import("./ui/mount")`, its own chunk.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { test } from "node:test";

const SRC = new URL(".", import.meta.url).pathname;
const UI = /^(react|react-dom|lucide-react|@astryxdesign\/core)(\/|$)/;

test("nothing main.ts imports, directly or not, imports React or Astryx components", () => {
  const start = resolve(SRC, "main.ts"), from = new Map<string, string | null>([[start, null]]);
  const bad: string[] = [];
  for (const todo = [start]; todo.length; ) {
    const file = todo.pop()!;
    // `import x from`, `import "x"` and `export ... from`; not `import type`, which leaves no code, nor `import()`, a chunk of its own
    for (const [, type, spec] of readFileSync(file, "utf8").matchAll(/^\s*(?:import|export)\s+(type\s+)?(?:[^'"`;]*?\sfrom\s+)?["']([^"']+)["']/gm)) {
      if (type) continue;
      if (UI.test(spec)) {
        const chain = [spec];
        for (let f: string | null | undefined = file; f; f = from.get(f)) chain.push(relative(SRC, f));
        bad.push(chain.join(" < "));
      }
      if (!spec.startsWith(".")) continue;
      const base = resolve(dirname(file), spec), hit = [base, base + ".ts", base + ".tsx"].find((p) => /\.tsx?$/.test(p) && existsSync(p));
      if (hit && !from.has(hit)) from.set(hit, file), todo.push(hit);
    }
  }
  assert.ok(from.size > 100, `only ${from.size} files reached: the import pattern no longer matches`);
  assert.deepEqual(bad, []);
});
