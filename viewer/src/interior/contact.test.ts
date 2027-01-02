import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { shadeUnder } from "./contact.ts";

const box = (w: number, h: number, d: number, y = 0) => new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0);

test("a chair has a patch of shade under it, dark in the middle and gone at its rim, seen from above", () => {
  const g = shadeUnder([box(0.5, 0.1, 0.5, 0.4), box(0.1, 0.4, 0.1)])!, { position, dark } = g.attributes;
  g.computeBoundingBox();
  assert.ok(g.boundingBox!.max.x > 0.25 && g.boundingBox!.max.x < 0.6);
  for (let i = 0; i < position.count; i++) {
    const rim = Math.max(Math.abs(position.getX(i)), Math.abs(position.getZ(i))) > 0.25;
    assert.equal(dark.getX(i), rim ? 0 : 1);
  }
  g.computeVertexNormals();
  for (let i = 0; i < position.count; i++) assert.ok(g.attributes.normal.getY(i) > 0.99);
});

test("no shade under what hangs on a wall, lies flat or is longer than a table", () => {
  assert.equal(shadeUnder([box(1, 1, 0.1, 1)]), undefined);
  assert.equal(shadeUnder([box(1, 0.02, 1)]), undefined);
  assert.equal(shadeUnder([box(9, 1, 0.1)]), undefined);
  assert.equal(shadeUnder([]), undefined);
});
