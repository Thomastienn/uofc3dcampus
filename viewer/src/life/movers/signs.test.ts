import assert from "node:assert/strict";
import { test } from "node:test";
import { signGeometry } from "./signs.ts";

test("sign quads face out of the bus: front +z, kerb side -x, rear -z", () => {
  const geo = signGeometry();
  geo.computeVertexNormals();
  const n = geo.getAttribute("normal");
  const at = (k: number) => [n.getX(4 * k), n.getY(4 * k), n.getZ(4 * k)].map((v) => Math.round(v) + 0);
  assert.deepEqual([at(0), at(1), at(2)], [[0, 0, 1], [-1, 0, 0], [0, 0, -1]]);
});
