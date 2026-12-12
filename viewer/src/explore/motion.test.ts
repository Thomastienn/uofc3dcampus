import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, follow, jump, player, phase as open } from "./motion.ts";
import { furniture } from "./rooms/furniture.ts";
import { artTrail } from "./trail.ts";
import { bakeFooting, footing } from "./footing.ts";

const origin = { x: 0, z: 0, bearing: 0 };

test("phase movement passes through fixtures in both views", () => {
  const room = furniture();
  room.block(0, -1, 10, 0.2);
  const p = player(origin);
  for (let i = 0; i < 60; i++) advance(p, open, new Set(["KeyW"]), origin, 1/60, true);
  assert.ok(p.z < -2);
  assert.ok(follow(p, open, false, 0.1, true).z > 1);
  assert.ok(room.boom(p.x, p.z, 0, 4) < 0.5);
});

test("movement is camera relative, normalized diagonally, with keyboard and analog sprint", () => {
  function run(bearing: number, keys: string[], stick = origin) {
    const p = player({ ...origin, bearing });
    for (let i = 0; i < 60; i++) advance(p, open, new Set(keys), stick, 1/60, false);
    return p;
  }
  const forward = run(Math.PI / 2, ["KeyW"]);
  assert.ok(forward.x > 2 && Math.abs(forward.z) < 1e-6);
  const diag = run(0, ["KeyW", "KeyD"]);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.z) - forward.x) < 1e-6);
  const fast = run(0, ["ShiftRight", "KeyW"]);
  assert.ok(fast.z < -5);
  assert.equal(fast.z, run(0, [], { ...origin, z: -1 }).z);
});

test("no second jump before landing and no camera on the far side of a wall", () => {
  const p = player(origin), floor = furniture();
  floor.block(0, 2, 4, 0.03);
  assert.ok(follow(p, floor, false, 0.05).z < 2);
  assert.equal(follow(p, floor, true, 0.05).visible, false);
  jump(p);
  advance(p, floor, new Set(), origin, 0.1, true);
  assert.ok(p.lift > 0);
  const rising = p.vy;
  jump(p);
  assert.equal(p.vy, rising);
  for (let i = 0; i < 10; i++) advance(p, floor, new Set(), origin, 0.1, true);
  assert.equal(p.lift, 0);
  assert.equal(p.vy, 0);
  const end = floor.move(0, 0, 0.5, 4);
  assert.ok(end.z < 2 && end.z > 1.6 && end.x > 0.49);
});

test("the uppermost paving wins over grass regardless of tile order", () => {
  const triangle = (y: number) => ({ fillPos: [-1,y,-1, 2,y,-1, -1,y,2] });
  const data = bakeFooting([triangle(-0.75), triangle(-0.95)]);
  assert.equal(footing(data, 0, 0), -0.75);
  assert.equal(footing(data, 20, 20), -1);
  assert.equal(footing(new Uint8Array(), 0, 0), -0.78);
});

test("the indoor boom keeps the eye below ceilings and remains clear of the avatar", () => {
  const p = { ...player(origin), zoom: 8, arm: 8, pitch: -0.52 };
  const eye = follow(p, open, false, 0.1, true);
  assert.ok(eye.height < 3 && eye.visible);
  assert.ok(follow(p, open, false, 0.1).height > eye.height);
});

test("art hunt counts once, skips missing models and can restart", () => {
  const artworks = new Map([["ART_BEAR", { x: 12, z: 0, name: "Bear" }], ["ART_KNA_DINO", { ...origin, name: "Dino" }]]);
  const trail = artTrail({ artworks, visible: (id) => id !== "ART_KNA_DINO" });
  assert.equal(trail.visit(origin, 0).total, 1);
  assert.equal(trail.visit(origin, 0).distance, 12);
  const here = { x: 11, z: 0 };
  assert.equal(trail.visit(here, 1).found, "Bear");
  assert.equal(trail.visit(here, 5).count, 1);
  assert.equal(trail.visit(here, 0).goal, null);
  trail.reset();
  assert.equal(trail.visit(origin, 0).count, 0);
});
