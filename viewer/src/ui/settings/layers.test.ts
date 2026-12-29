import assert from "node:assert/strict";
import { test } from "node:test";
import { readShown, SHOWN, shownNow } from "./layers.ts";

test("the layers and the space between floors read back as saved, without the ones that are not kept", () => {
  const layers = { ground: true, walls: false, shells: true, osm: true, textures: false, graph: true, counts: true };
  const now = shownNow(layers, 2.5);
  assert.deepEqual(now, { layers: { ground: true, walls: false, shells: true, osm: true }, explode: 2.5 });
  assert.deepEqual(readShown(JSON.stringify(now)), now);
});

test("readShown: junk is as it starts", () => {
  for (const s of [null, "null", "{no", '{"layers":[],"explode":9}', '{"layers":{"walls":"off"},"explode":"2"}']) assert.deepEqual(readShown(s), SHOWN);
});
