import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "../../dev/nodeImports.ts";

mock.timers.enable({ apis: ["setInterval"] });
const { mapZones } = await import("./zones.ts");
const { built } = await import("../../life/hooks.ts");
const { ui } = await import("../../ui/store.ts");
const settle = () => new Promise((r) => setTimeout(r));

test("a map mode whose data did not load asks for it again when it is picked again", async (t) => {
  t.mock.method(console, "warn", () => {});
  let down = true;
  const asked: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    asked.push(url);
    return down ? new Response("", { status: 503 }) : new Response('{"credits":[],"rooms":{}}');
  });
  mapZones({ redraw() {} } as never, () => {}, { nodeY: () => 0 });
  built();
  const pick = async (mapMode: "seats" | "none") => (ui.set({ mapMode }), settle());
  await pick("seats");
  await pick("none");
  down = false;
  await pick("seats");
  assert.equal(asked.filter((u) => u === "/room_facts.json").length, 2);
  await pick("none");
  await pick("seats");
  assert.equal(asked.filter((u) => u === "/room_facts.json").length, 2, "once it is in, it is kept");
});
