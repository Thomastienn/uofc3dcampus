import assert from "node:assert/strict";
import { test } from "node:test";

test("each device gets its own way to the home screen, and none once the map is there", async () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: () => {} });
  const { wayOf } = await import("./install.ts");
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)", mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", android = "Mozilla/5.0 (Linux; Android 10; K)";
  assert.equal(wayOf(iphone, 5, false, false), "steps");
  assert.equal(wayOf(mac, 5, false, false), "steps"); // an iPad
  assert.equal(wayOf(mac, 0, false, false), "other");
  assert.equal(wayOf(android, 5, false, true), "prompt");
  assert.equal(wayOf(iphone, 5, true, false), null);
});
