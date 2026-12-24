import assert from "node:assert/strict";
import { test } from "node:test";
import { send } from "./live.ts";

test("a report counts as sent only when the server kept it", async (t) => {
  const r = { id: "0b0e8a52-54a5-4a3c-9d8e-0f7f3a1c2b4d", kind: "info" as const, text: "", about: "", link: "", device: "" };
  const net = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  assert.equal(await send(r), true);
  net.mock.mockImplementation(async () => Response.json({ error: "full" }, { status: 502 }));
  assert.equal(await send(r), false);
  net.mock.mockImplementation(() => Promise.reject(new TypeError("offline")));
  assert.equal(await send(r), false);
});
