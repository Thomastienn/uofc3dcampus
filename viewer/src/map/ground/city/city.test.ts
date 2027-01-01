import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { atLeast, readBlocks } from "./blocks.ts";
import { cityGround } from "./land.ts";

const file = (name: string) => {
  const b = readFileSync(new URL(`../../../../../data/images/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
};
const campus = () => 7;

test("of sizes sorted down, those at least as large as asked are counted", () => {
  assert.deepEqual([6, 5, 4, 0].map((least) => atLeast([5, 5, 3, 1], least)), [0, 2, 2, 4]);
  assert.equal(atLeast([], 1), 0);
});

test("the land is the campus's own in its window, the hills past it, and runs out flat at the rim", () => {
  const { y, shape } = cityGround(new Int16Array(file("city_land.bin")), campus);
  assert.equal(y(0, 0), 7);
  assert.ok(y(300, -4200) > 60, `Nose Hill: ${y(300, -4200)}`);
  assert.ok(y(5000, 3700) < -30, `the Bow valley: ${y(5000, 3700)}`);
  assert.ok(Math.abs(y(-6679, 0)) < 0.5 && Math.abs(y(9000, 9000)) < 0.5);
  const g = shape(), p = g.attributes.position, n = g.attributes.normal, i = g.index!;
  for (let k = 0; k < i.count; k++) {
    const [px, pz] = [p.getX(i.getX(k)), p.getZ(i.getX(k))];
    assert.ok(n.getY(i.getX(k)) > 0.5, "the land faces up");
    assert.ok(px < -1469 || px > 1019 || pz < -1264 || pz > 1864, `none under campus, where it could show through: ${px}, ${pz}`);
  }
});

for (const [name, bytes, least] of [["city_buildings.bin", 12, 100_000], ["city_trees.bin", 6, 100_000]] as const)
  test(`${name}: whole records, one run a block, the largest first, none on campus`, () => {
    const buf = file(name), v = new DataView(buf);
    const size = (o: number) => (bytes === 12 ? Math.max(v.getUint16(o + 4, true), v.getUint16(o + 8, true) + v.getUint8(o + 11)) / 10 : v.getUint8(o + 4) / 4);
    const all = readBlocks(buf, bytes, () => 0, (_v, o) => ({ own: [1, 2, 3, 4, 5], high: size(o), size: size(o) }));
    assert.equal(buf.byteLength % bytes, 0);
    assert.ok(buf.byteLength / bytes > least);
    assert.ok(all.length < 100, `${all.length} blocks, so as many draw calls`);
    assert.equal(all.reduce((n, b) => n + b.sizes.length, 0), buf.byteLength / bytes);
    for (const { at, sizes, box } of all) {
      for (let k = 1; k < sizes.length; k++) assert.ok(sizes[k] <= sizes[k - 1] + 0.11); // the file rounds after it sorts
      for (let k = 0; k < at.length; k += 8) assert.ok(!(at[k] > -1400 * 4 && at[k] < 900 * 4 && at[k + 1] > -1200 * 4 && at[k + 1] < 1700 * 4));
      assert.ok(box.max.x - box.min.x < 1700);
    }
  });
