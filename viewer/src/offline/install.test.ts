import assert from "node:assert/strict";
import { test } from "node:test";

const kept = new Map<string, string>(), heard = new Map<string, (e: unknown) => void>();
const device = { userAgent: "Mozilla/5.0 (X11; Linux x86_64)", maxTouchPoints: 0 };
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: (t: string, f: (e: unknown) => void) => heard.set(t, f) });
Object.defineProperty(globalThis, "navigator", { configurable: true, value: device });
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } });

test("each device gets its own way to the home screen, and none once the map is there", async () => {
  const { wayOf } = await import("./install.ts");
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)", mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", android = "Mozilla/5.0 (Linux; Android 10; K)";
  assert.equal(wayOf(iphone, 5, false, false), "steps");
  assert.equal(wayOf(mac, 5, false, false), "steps"); // an iPad
  assert.equal(wayOf(mac, 0, false, false), "other");
  assert.equal(wayOf(android, 5, false, true), "prompt");
  assert.equal(wayOf(iphone, 5, true, false), null);
});

test("the card is offered where there is a way, and not again once used", async () => {
  const { install } = await import("./install.ts");
  assert.equal(install.offered(), false, "a browser with no way");
  device.userAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)";
  assert.equal(install.offered(), true);
  let asked = 0;
  heard.get("beforeinstallprompt")!({ preventDefault() {}, prompt: async () => void asked++ });
  assert.equal(install.way(), "prompt");
  install.prompt();
  assert.deepEqual([asked, install.offered(), kept.size], [1, false, 1]);
});
