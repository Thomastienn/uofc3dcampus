import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "../../dev/nodeImports.ts";

mock.timers.enable({ apis: ["setInterval"] });
const { mapZones } = await import("./zones.ts");
const { built } = await import("../../life/hooks.ts");
const { ui } = await import("../../ui/store.ts");
const { zoneUniforms } = await import("./zoneShader.ts");
const { CELL, RECT } = await import("./territory.ts");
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

test("on the normal map a past year paints the ground where a building came later, and only there; today paints nothing", async () => {
  const dates = (...d: string[]) => ({ completion: { label: "", dates: d } });
  // a right-angled plot each, 60 m a side: MS stood in 1990, TFDL came later
  mapZones({ redraw() {} } as never, (f) => { f("MS", 0, 0, 60, 0, 0, 60); f("TFDL", 200, 0, 260, 0, 200, 60); }, { nodeY: () => 0 });
  await settle(); // it hears that the models are in
  ui.set({ mapMode: "none", buildings: [{ id: "MS", name: "" }, { id: "TFDL", name: "" }], facts: { buildings: { MS: dates("May 1969"), TFDL: dates("January 2011") } } as never });
  const painted = (x: number, z: number) => {
    const { image: { data, width } } = zoneUniforms.cfZoneMap.value as unknown as { image: { data: Uint8Array; width: number } };
    return data[4 * (Math.floor((z - RECT[1]) / CELL) * width + Math.floor((x - RECT[0]) / CELL)) + 3] > 0;
  };
  assert.equal(zoneUniforms.cfZone.value, 0);
  ui.set({ year: 1990 });
  assert.equal(zoneUniforms.cfZone.value, 4);
  assert.deepEqual([painted(210, 10), painted(10, 10), painted(195, 10)], [true, false, false], "no zone round it, as a map mode has");
  ui.set({ year: 1960 });
  assert.deepEqual([painted(210, 10), painted(10, 10)], [true, true]);
  ui.set({ year: null });
  assert.equal(zoneUniforms.cfZone.value, 0);
  ui.set({ mapMode: "open" });
  assert.ok(painted(195, 10), "a map mode's zone reaches round the building");
  ui.set({ mapMode: "none", year: 1990 });
  assert.deepEqual([painted(210, 10), painted(195, 10)], [true, false], "and leaves the past year's ground as it was");
  ui.set({ year: null });
});
