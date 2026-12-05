// No throwaway hooks in the source: reach the scene through window.cf (dev/api.ts, ?dev) instead of patching main.ts.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const SRC = new URL("..", import.meta.url).pathname;
const BANNED = ["(window as any).__", "(globalThis as any).__", "// TEMP"];

test("no TEMP comments or ad-hoc window/globalThis hooks under src", () => {
  const hits: string[] = [];
  for (const f of readdirSync(SRC, { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(f) || /\.test\.tsx?$/.test(f)) continue;
    const text = readFileSync(join(SRC, f), "utf8");
    for (const b of BANNED) if (text.includes(b)) hits.push(`${f}: ${b}`);
  }
  assert.deepEqual(hits, [], "use window.cf (dev/api.ts) for scene access, and remove TEMP code before committing");
});
