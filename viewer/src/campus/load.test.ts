import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { test } from "node:test";
import * as THREE from "three";
import { binWriter } from "../bin.ts";
import "../dev/nodeImports.ts";
import type { BuiltFloor } from "./scene.ts";

const { loadBuilding } = await import("./load.ts");

/** Building "AB" with a vector floor and a raster-only one; `down` fails the fetch of its floors. */
async function building() {
  const head = binWriter().pack({ ground: [], floors: ["1", "2"].map((n, i) => ({ id: `AB/${n}`, order: i, y: 4 * i, raster: i === 1, region: [0, 0, 1, 1], x: {}, rooms: [] })) });
  const w = binWriter(), wall = w.add("wall", "wall", Int16Array.from([0, 0, 32767, 0, 0, 32767]), [0, 0, 0], [10, 1, 10]);
  const floors = w.pack({ floors: [{ parts: [wall], areas: [] }, { parts: [], areas: [] }] });
  const net = { down: false, asked: 0 };
  globalThis.fetch = (async (url: string) => {
    if (!url.endsWith(".floors.bin")) return new Response(gzipSync(head));
    net.asked++;
    if (net.down) throw new TypeError("Failed to fetch");
    return new Response(gzipSync(floors));
  }) as typeof fetch;
  const plans = { raster: async (g: THREE.Group) => void g.add(Object.assign(new THREE.Mesh(), { name: "raster" })) };
  type Args = Parameters<typeof loadBuilding>;
  const b = await loadBuilding({ ground: new THREE.Group(), baseY: () => 0 } as unknown as Args[0], plans as unknown as Args[1], { building() {} } as unknown as Args[2],
    { id: "AB", names: [] } as unknown as Args[3], { center: [0, 0] } as unknown as Args[4]);
  return { b, net, drawn: () => b.floors.map((f: BuiltFloor) => f.group.children.map((o) => o.name)) };
}

test("a failed fetch of the floors is tried again, and leaves no second copy of a raster plan", async () => {
  const { b, net, drawn } = await building();
  net.down = true;
  await assert.rejects(b.fill());
  net.down = false;
  await b.fill();
  assert.equal(net.asked, 2);
  assert.deepEqual(drawn(), [["wall", "shade"], ["raster"]]);
});

test("floors are fetched once, freed by unload, and fetched again after it", async () => {
  const { b, net, drawn } = await building();
  await Promise.all([b.fill(), b.fill()]);
  assert.equal(net.asked, 1);
  assert.equal(b.floors[0].walls?.length, 4);
  b.unload();
  assert.deepEqual(drawn(), [[], []]);
  assert.equal(b.floors[0].walls, undefined);
  assert.ok(!b.group.children.some((o) => o.name === "floorBatch"));
  await b.fill();
  assert.equal(net.asked, 2);
  assert.deepEqual(drawn(), [["wall", "shade"], ["raster"]]);
});
