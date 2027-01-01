import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Level } from "../../../quality.ts";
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
  await Promise.resolve();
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
