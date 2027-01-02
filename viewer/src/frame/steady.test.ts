import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { shareOf, SHIFTS, steady } from "./steady.ts";

test("the shifts cover one pixel evenly and do not move the picture on average", () => {
  assert.equal(new Set(SHIFTS.map((s) => `${Math.floor((s.x + 0.5) * 4)},${Math.floor((s.y + 0.5) * 3)}`)).size, 12); // each cell of a 4 x 3 grid
  for (const k of ["x", "y"] as const) assert.ok(Math.abs(SHIFTS.reduce((a, s) => a + s[k], 0) / SHIFTS.length) < 0.04);
});

test("a sharp screen draws fewer of its pixels, never under half its width and height, an ordinary one all", () => {
  assert.equal(shareOf(1366, 768), 1);
  assert.equal(shareOf(1920, 1080), 1);
  assert.ok(shareOf(2560, 1440) > 0.75 && shareOf(2560, 1440) < 1); // at half, moving looked out of focus
  assert.equal(shareOf(5120, 2880), 0.5);
});

test("the past counts only while the camera, the scene and the screen stay as they were", () => {
  let w = 800, quad: any;
  const renderer = { getDrawingBufferSize: (v: THREE.Vector2) => v.set(w, 600), setRenderTarget() {}, render: (m: THREE.Mesh) => (quad = m) } as unknown as THREE.WebGLRenderer;
  const s = steady(renderer), shot = new THREE.WebGLRenderTarget(1, 1), camera = new THREE.PerspectiveCamera(), none = new THREE.Texture();
  const add = (news: boolean) => {
    camera.updateMatrixWorld();
    s.add(shot, none, none, s.next(), camera, none, 0, news);
    const u = quad.material.uniforms;
    return ["fresh", "moved", "quiet"].filter((k) => u[k].value).join();
  };
  assert.equal(add(false), "fresh,quiet");
  assert.equal(add(false), "quiet");
  assert.equal(add(true), ""); // a layer was switched on, say
  camera.position.x = 1;
  assert.equal(add(false), "moved");
  assert.equal(add(false), "quiet");
  w = 900;
  assert.equal(add(false), "fresh,quiet");
  s.reset(false);
  assert.equal(add(false), "fresh,quiet");
});
