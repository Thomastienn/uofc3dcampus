import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "../dev/nodeImports.ts";

test("with site storage blocked, start-up reads nothing saved and settings last for the visit", async () => {
  mock.timers.enable({ apis: ["setInterval"] }); // the loading bar's
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("denied", "SecurityError"); } });
  await import("./boot.ts");
  assert.equal(localStorage.getItem("quality"), null);
  localStorage.setItem("quality", "low");
  assert.equal(localStorage.getItem("quality"), "low");
});
