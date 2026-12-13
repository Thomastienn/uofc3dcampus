// node --test: the #cam links of the orbit view mean the same as the app's
import { test } from "node:test";
import assert from "node:assert/strict";
import { offset, readCam, toApp, toCity, viewOf } from "./src/orbit.js";

test("a link read and written back is the same link", () => {
  for (const v of [[0, 0, 664, 52.1, 0], [-210.5, 133.2, 90, 12, 275.5], [400, -300, 1500, 89, 90]]) {
    const [x, z, ...rest] = v;
    assert.deepEqual(readCam(`#cam=${v}`), v);
    assert.deepEqual(viewOf(...toApp(...toCity(x, z)), ...offset(...rest)), v);
  }
});
test("pitch and bearing may be left off, junk is refused", () => {
  assert.deepEqual(readCam("#cam=1,2,300"), [1, 2, 300, 52, 0]);
  for (const h of ["", "#cam=1,2", "#cam=1,2,x", "#cam=1,2,0"]) assert.equal(readCam(h), null);
});
test("bearing 90 looks east, so the camera sits west of its target", () => {
  const [dx, dy, dz] = offset(100, 30, 90);
  assert.ok(dx < -86 && Math.abs(dy) < 1e-9 && Math.abs(dz - 50) < 1e-9);
});
