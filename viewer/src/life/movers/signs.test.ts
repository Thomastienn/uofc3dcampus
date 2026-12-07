import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { NO_AO } from "../../post.ts";
import { busSigns, signGeometry, signRow, signText, type Panel } from "./signs.ts";

const buses = JSON.parse(readFileSync(new URL("../../../../models/_vehicles/buses.json", import.meta.url), "utf8")) as
  { kinds: Record<string, { signs: Panel[] }> };

test("every bus kind's sign quads face out of the bus: front +z, kerb side -x, rear -z", () => {
  const out = { front: [0, 0, 1], side: [-1, 0, 0], rear: [0, 0, -1] };
  for (const [kind, { signs }] of Object.entries(buses.kinds)) {
    assert.ok(signs.length, kind);
    const geo = signGeometry(signs);
    geo.computeVertexNormals();
    const n = geo.getAttribute("normal");
    signs.forEach(({ cell }, k) => assert.deepEqual([n.getX(4 * k), n.getY(4 * k), n.getZ(4 * k)].map((v) => Math.round(v) + 0), out[cell], `${kind} ${cell}`));
  }
});

test("sign text: route and headsign in capitals, MAX Orange by name", () => {
  assert.deepEqual(signText("9", "Dalhousie Station"), { front: "9 DALHOUSIE STATION", rear: "9" });
  assert.deepEqual(signText("MO", "Brentwood"), { front: "MAX ORANGE BRENTWOOD", rear: "MO" });
  assert.equal(signRow(3, 1), 7);
});

test("bus signs sit on NO_AO so moving buses do not bake into static AO", () => {
  const s = busSigns(Object.values(buses.kinds)[0].signs, new THREE.MeshBasicMaterial(), 4);
  assert.ok(s.mesh.layers.isEnabled(NO_AO));
  assert.ok(!s.mesh.layers.isEnabled(0));
});
