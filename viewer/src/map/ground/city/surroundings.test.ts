import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Level } from "../../../quality.ts";
import { painted } from "../../../life/light/horizon.ts";
import { hills } from "./land.ts";
import { shouldShowSurroundings, surroundings, SURROUNDINGS_URL } from "./surroundings.ts";

test("shouldShowSurroundings is true only on high when enabled", () => {
  assert.equal(shouldShowSurroundings("verylow", true), false);
  assert.equal(shouldShowSurroundings("low", true), false);
  assert.equal(shouldShowSurroundings("medium", true), false);
  assert.equal(shouldShowSurroundings("high", true), true);
  assert.equal(shouldShowSurroundings("high", false), false);
});

test("surroundings lazy-loads once on high, casts and takes shadows, and hides on lower tiers or switch off", async () => {
  let cur: Level = "medium";
  let onLvl = () => {};
  const group = new THREE.Group();
  let redraws = 0;
  const host = {
    level: () => cur,
    onLevel: (fn: () => void) => { onLvl = fn; },
    part: () => group,
    y: () => 0,
    hillsMat: new THREE.Material(),
    redraw: () => { redraws++; },
    renderer: { shadowMap: { needsUpdate: false } },
  };

  let fetches: string[] = [];
  const mesh = new THREE.Mesh();
  const root = new THREE.Group();
  root.add(mesh);
  const roof = new THREE.MeshStandardMaterial({ name: "surroundings_roof" });
  root.add(new THREE.Mesh(undefined, roof), new THREE.Mesh(undefined, roof)); // one roof material, a mesh per square

  const ctl = surroundings(host, async (url) => {
    fetches.push(url);
    return root;
  });

  // Medium: never fetches
  ctl.setEnabled(true);
  assert.equal(fetches.length, 0);
  assert.equal(group.visible, false);

  // Switch to high while disabled: still never fetches
  ctl.setEnabled(false);
  cur = "high";
  onLvl();
  assert.equal(fetches.length, 0);

  // Enable on high: fetches once, and the shadows are drawn again with its houses
  ctl.setEnabled(true);
  await import("./cladding.ts"); // its shaders come with the model
  await new Promise((f) => setTimeout(f));
  assert.deepEqual(fetches, [SURROUNDINGS_URL]);
  assert.equal(group.visible, true);
  assert.equal(group.children.length, 1);
  assert.ok(mesh.castShadow && mesh.receiveShadow && mesh.layers.isEnabled(0));
  assert.ok(host.renderer.shadowMap.needsUpdate);
  assert.equal(roof.customProgramCacheKey().split("aerialRoof").length, 2); // the aerial goes on the roofs, once

  // Drop to medium and return to high: hides, off the graphics card, then re-shows without refetching
  let freed = 0;
  mesh.geometry.addEventListener("dispose", () => freed++);
  cur = "medium";
  onLvl();
  assert.deepEqual([group.visible, freed], [false, 1]);
  cur = "high";
  onLvl();
  assert.equal(group.visible, true);
  assert.equal(fetches.length, 1);
  assert.ok(redraws >= 4);
});

test("the city past campus is asked for again after a failure, hides its trees with the trees, and leaves the graphics card off high", async () => {
  let cur: Level = "high", onLvl = () => {}, fail = true, asked = 0, freed = 0;
  const parts = { surroundings: new THREE.Group(), trees: new THREE.Group() }, house = new THREE.Mesh(), tree = new THREE.Mesh();
  for (const m of [house, tree]) m.geometry.addEventListener("dispose", () => freed++);
  const settle = () => new Promise((f) => setTimeout(f));
  const host = { level: () => cur, onLevel: (fn: () => void) => { onLvl = fn; }, part: (k: "surroundings" | "trees") => parts[k], y: () => 0, hillsMat: new THREE.Material(), redraw() {}, renderer: { shadowMap: { needsUpdate: false } } };
  surroundings(host, async () => new THREE.Group(), async () => {
    asked++;
    if (fail) throw new Error("offline");
    return { built: [house], trees: [tree] };
  });
  onLvl();
  await settle();
  assert.deepEqual([asked, hills.value, painted.value], [1, 0, 1]);

  fail = false;
  onLvl();
  await settle();
  assert.deepEqual([asked, hills.value, painted.value], [2, 1, 0], "the real Downtown stands for the painted one");
  assert.ok(parts.trees.children[0].visible && tree.parent === parts.trees.children[0]);

  cur = "medium";
  onLvl();
  assert.deepEqual([parts.trees.children[0].visible, freed, hills.value, painted.value], [false, 2, 0, 1]);
  cur = "high";
  onLvl();
  await settle();
  assert.deepEqual([asked, parts.trees.children[0].visible], [2, true]);
});
