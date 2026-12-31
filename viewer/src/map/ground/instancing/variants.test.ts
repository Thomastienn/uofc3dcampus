import assert from "node:assert/strict";
import { test } from "node:test";
import { hash, pick, pickTree, wider } from "./variants.ts";

const kinds = [{ kind: "a", weight: 0 }, { kind: "b", weight: 3 }, { kind: "c", weight: 1 }, { kind: "d", weight: 0 }];

test("hash is stable and in 0..1", () => {
  assert.equal(hash(12.3, -45.6), hash(12.3, -45.6));
  assert.notEqual(hash(12.3, -45.6), hash(12.3, -45.6, 1));
  for (let i = 0; i < 1000; i++) {
    const h = hash(i * 7.1, -i * 3.3, i % 3);
    assert.ok(h >= 0 && h < 1);
  }
});

test("pick follows the weights and never picks weight 0", () => {
  const n: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) {
    const k = pick(kinds, hash(i * 2.7, i * -1.3)).kind;
    n[k] = (n[k] ?? 0) + 1;
  }
  assert.equal(n.a, undefined);
  assert.equal(n.d, undefined);
  assert.ok(Math.abs(n.b / 4000 - 0.75) < 0.05, `b ${n.b}`);
  assert.ok(Math.abs(n.c / 4000 - 0.25) < 0.05, `c ${n.c}`);
});

test("pick ends of the range land on weighted kinds", () => {
  assert.equal(pick(kinds, 0).kind, "b");
  assert.equal(pick(kinds, 1).kind, "c");
  assert.equal(pick(kinds, 0.999999).kind, "c");
});

test("pickTree takes a named kind, else picks within the group, else any kind", () => {
  const trees = [{ kind: "spruce", weight: 1, group: "c" }, { kind: "pine", weight: 1, group: "c" }, { kind: "ash", weight: 1, group: "b" }];
  assert.equal(pickTree(trees, 1, 2, "pine").kind, "pine");
  for (let i = 0; i < 50; i++) assert.equal(pickTree(trees, i, -i, "b").kind, "ash");
  for (let i = 0; i < 50; i++) assert.notEqual(pickTree(trees, i, -i, "c").kind, "ash");
  assert.equal(pickTree(trees, 3, 4, "").kind, pick(trees, hash(3, 4)).kind);
});

test("a slim model is widened to its group's crown, one already wide enough or of no group is left, and none loses its kind", () => {
  assert.ok(Math.abs(wider("b", 0.7, 0.5) * 0.7 - 0.92) < 1e-9);
  assert.equal(wider("b", 1.1, 0.5), 1);
  assert.equal(wider("b", 0.2, 0.5), 1.6);
  assert.equal(wider(undefined, 0.4, 0.5), 1);
  assert.ok(wider("c", 0.45, 0) < wider("c", 0.45, 1));
});
