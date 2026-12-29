import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import "../dev/nodeImports.ts";
import { PRESETS } from "../quality.ts";

const ctx = { createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} };
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => ctx }) } });
const { plainLight } = await import("./plainLight.ts");
const { groundTint } = await import("./look.ts");

test("the Dark theme dims the plain map's sun, sky, ground, fog and background, and leaving it brings each back exactly", () => {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(), fog = new THREE.Fog(0);
  const plain = plainLight(scene, sun, hemi, fog), light = () => [sun.intensity, hemi.intensity, scene.environmentIntensity, groundTint.value.g, fog.color.g];
  const colours = () => [sun, hemi].map((l) => l.color.getHex()).concat(hemi.groundColor.getHex(), fog.color.getHex());
  plain.set(PRESETS.verylow, false);
  const day = light(), was = colours(), sky = scene.background;
  plain.set(PRESETS.verylow, true);
  light().forEach((v, i) => assert.ok(v > 0 && v < day[i], `${i}: ${v} under ${day[i]}`));
  assert.notEqual(scene.background, sky);
  plain.set(PRESETS.verylow, false);
  assert.deepEqual([light(), colours(), scene.background === sky], [day, was, true]);
});

test("with Sky and seasons on the background is left to the sky", () => {
  const scene = new THREE.Scene();
  plainLight(scene, new THREE.DirectionalLight(), new THREE.HemisphereLight(), new THREE.Fog(0)).set(PRESETS.low, false);
  assert.equal(scene.background, null);
});
