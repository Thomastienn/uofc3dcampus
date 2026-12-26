import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { atOnce } from "../../../paced.ts";
import { grow } from "./grow.ts";
import { HABITS } from "./habits.ts";
import { REACH } from "./skin.ts";

/** A brown trunk of 12 m under a green ball or cone, as the models have them. */
function model(cone: boolean) {
  const trunk = new THREE.CylinderGeometry(0.15, 0.3, 9, 7).translate(0, 4.5, 0), crown = cone ? new THREE.ConeGeometry(3, 11, 10, 8).translate(0, 6.5, 0) : new THREE.SphereGeometry(3.5, 12, 10).translate(0, 8.5, 0);
  const n = trunk.attributes.position.count, m = crown.attributes.position.count, g = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...trunk.attributes[k].array, ...crown.attributes[k].array]), trunk.attributes[k].itemSize));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Array.from({ length: n + m }, (_, i) => (i < n ? [0.5, 0.35, 0.25] : [0.2, 0.5, 0.1])).flat()), 3));
  return g.setIndex([...trunk.index!.array, ...[...crown.index!.array].map((i) => i + n)]);
}

for (const [kind, h] of Object.entries(HABITS))
  test(`${kind} grows inside its model, thickest wood first`, () => {
    const t0 = performance.now(), { wood, sizes, leaves } = atOnce(grow(kind, model(!!h.whorl), false, 0, 3)), ms = performance.now() - t0, p = wood.attributes.position, at = new THREE.Vector3();
    assert.equal(wood.index!.count, sizes.length * 3);
    assert.ok(sizes.every((s, i) => !i || s <= sizes[i - 1]));
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i);
      assert.ok(Math.hypot(at.x, at.z) < 5.2 && at.y > -0.4 && at.y < 13.5, `wood at ${at.toArray()}`);
    }
    // its outside is what is drawn: a face looks the way its corners' normals do, but for a few where a tube bends sharply
    const N = wood.attributes.normal, idx = wood.index!, [a, b, c, n0] = Array.from({ length: 4 }, () => new THREE.Vector3());
    let inward = 0;
    for (let f = 0; f < idx.count; f += 3) {
      a.fromBufferAttribute(p, idx.getX(f)), b.fromBufferAttribute(p, idx.getX(f + 1)).sub(a), c.fromBufferAttribute(p, idx.getX(f + 2)).sub(a);
      if (b.cross(c).dot(n0.fromBufferAttribute(N, idx.getX(f))) < 0) inward++;
    }
    assert.ok(inward < 0.05 * sizes.length, `${inward} of ${sizes.length} faces look inward`);
    if (!h.cards) return assert.equal(leaves, null);
    const { position, reach, leafAt } = leaves!.attributes, n = position.count / 4;
    if (process.env.SAY) console.log(kind, "cards", n, "wood tris", sizes.length, "verts", p.count, ms.toFixed(0), "ms");
    assert.ok(n > 800 && n < 9000 && sizes.length < 90000, `${n} cards, ${sizes.length} triangles of wood`);
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.hypot(position.getX(i) + reach.getX(i) * REACH, position.getZ(i) + reach.getZ(i) * REACH) < 6 && leafAt.getX(i) <= 1);
      assert.ok(position.getY(i) > -0.5);
    }
  });
