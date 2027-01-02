import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { closedRoom } from "./closedRoom.ts";

/** A room whose GPU says at once whether a pixel is open. */
function room() {
  let open = false, late = false, asked = false;
  const gl = { createQuery: () => ({}), beginQuery() {}, endQuery: () => void (asked = true), QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getQueryParameter: (_: unknown, k: number) => (k === 1 ? asked && !late : open) };
  const shadowMap = { needsUpdate: false, autoUpdate: false };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), ground = new THREE.Group(), chair = new THREE.Mesh();
  ground.userData.outdoors = true;
  scene.add(ground, chair);
  const r = closedRoom({ getContext: () => gl, domElement: new EventTarget(), shadowMap } as unknown as THREE.WebGLRenderer, scene, camera);
  r.indoors(true);
  /** Draws a frame: whether the outdoors was in it, and whether the answer asks for another. */
  const frame = () => {
    let seen = false;
    r.draw(() => {
      seen = ground.visible;
      assert.ok(chair.visible);
      const probe = scene.children.find(r.asks) as THREE.Mesh;
      if (probe.visible) (probe.onBeforeRender as () => void)(), (probe.onAfterRender as () => void)();
    });
    assert.ok(ground.visible, "back after each frame");
    return { seen, again: r.opened() };
  };
  const settle = () => { for (let i = 0; i < 12; i++) frame(); };
  return { r, frame, settle, camera, shadowMap, ground, set: (o: boolean, l = false) => ((open = o), (late = l)) };
}

test("the outdoors goes once no pixel has been open for some frames, and is back the moment one is", () => {
  const { frame, settle, set } = room();
  assert.ok(frame().seen);
  settle();
  assert.ok(!frame().seen);
  set(true);
  assert.ok(frame().again, "asks for the frame with the view in it");
  assert.ok(frame().seen);
});

test("it stays in for shadows, after a jump or a fast turn, and outside", () => {
  const { r, frame, settle, camera, shadowMap } = room();
  settle();
  shadowMap.autoUpdate = true;
  assert.ok(frame().seen);
  shadowMap.autoUpdate = false;
  assert.ok(!frame().seen);
  camera.rotation.y = 1;
  assert.ok(frame().seen);
  assert.ok(frame().seen, "nor on the answers of the view before");
  settle();
  camera.position.x = 5;
  assert.ok(frame().seen);
  settle();
  r.indoors(false);
  assert.ok(frame().seen);
});

test("a frame drawn without asking, the last answer still on its way, is followed by one that asks", () => {
  const { frame, settle, set } = room();
  settle();
  set(false, true);
  frame(); // asks, no answer yet
  assert.ok(!frame().again);
  set(false);
  assert.ok(frame().again);
  assert.ok(!frame().again, "once");
});
