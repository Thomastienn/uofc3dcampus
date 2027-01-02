import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { foliage } from "./foliage.ts";

/** A trunk (red channel over green) under a crown ball (green). */
function tree() {
  const trunk = new THREE.CylinderGeometry(0.2, 0.2, 2, 5).translate(0, 1, 0), crown = new THREE.SphereGeometry(2, 8, 6).translate(0, 4, 0);
  const n = trunk.attributes.position.count, m = crown.attributes.position.count, g = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...trunk.attributes[k].array, ...crown.attributes[k].array]), trunk.attributes[k].itemSize));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Array.from({ length: n + m }, (_, i) => (i < n ? [0.5, 0.3, 0.2] : [0.2, 0.5, 0.1])).flat()), 3));
  g.setIndex([...trunk.index!.array, ...[...crown.index!.array].map((i) => i + n)]);
  return { g, trunk: trunk.index!.count };
}
const green = ([r, g]: [number, number, number]) => g > r;

test("the trunk stays, cards replace the crown and keep its place and colour", () => {
  const { g, trunk } = tree(), out = foliage(g, "low", false, 1, (c) => +green(c)), at = out.attributes, cards = [];
  for (let i = 0; i < at.position.count; i++) if (at.lifeSpray.getZ(i) === 1) cards.push(i);
  assert.ok(cards.length > 0 && cards.length % 4 === 0);
  const hull = [...out.index!.array].filter((i) => at.lifeSpray.getZ(i) > 0.25 && at.lifeSpray.getZ(i) < 0.75);
  assert.equal(out.index!.count, trunk + hull.length + (cards.length / 4) * 6);
  // closed and facing out: each edge runs once each way, and the volume is positive, inside the crown's
  const edges = new Set<string>(), v = [0, 1, 2].map(() => new THREE.Vector3());
  let volume = 0;
  for (let f = 0; f < hull.length; f += 3) {
    for (const k of [0, 1, 2]) edges.add(`${hull[f + k]},${hull[f + ((k + 1) % 3)]}`);
    const [a, b, c] = v.map((p, k) => p.fromBufferAttribute(at.position, hull[f + k]).setY(p.y - 4));
    volume += a.dot(b.cross(c)) / 6;
  }
  assert.equal(edges.size, hull.length);
  for (const e of edges) assert.ok(edges.has(e.split(",").reverse().join()), `edge ${e} is open`);
  assert.ok(volume > 8 && volume < 33.5, `hull of ${volume} m3 in a crown of 33.5`);
  for (const i of cards) {
    assert.ok(green([at.color.getX(i), at.color.getY(i), at.color.getZ(i)]));
    const d = Math.hypot(at.position.getX(i), at.position.getY(i) - 4, at.position.getZ(i));
    assert.ok(d < 4, `a card corner ${d} m from the crown's middle`);
    assert.ok(Math.abs(Math.hypot(at.normal.getX(i), at.normal.getY(i), at.normal.getZ(i)) - 1) < 0.02);
  }
});

test("a tree with no leaves is left as it is; the same seed gives the same crown", () => {
  const { g } = tree(), bare = foliage(g, "low", false, 1, () => 0);
  assert.equal(bare.index!.count, g.index!.count);
  const [a, b] = [0, 1].map(() => foliage(g, "medium", true, 3, (c) => +green(c)).attributes.position.array);
  assert.deepEqual(a, b);
});

test("the hull is dark deep inside a near crown, and light where it is the far crown's outside", () => {
  const { g } = tree(), light = (tier: "high" | "verylow" | "speck") => {
    const at = foliage(g, tier, false, 1, (c) => +green(c)).attributes.lifeSpray;
    return Array.from({ length: at.count }, (_, i) => i).filter((i) => at.getZ(i) > 0.25 && at.getZ(i) < 0.75).map((i) => at.getX(i));
  };
  assert.ok(light("high").every((l) => l < 0.5));
  for (const far of ["verylow", "speck"] as const) assert.ok(light(far).every((l) => l > 0.9), far);
});
