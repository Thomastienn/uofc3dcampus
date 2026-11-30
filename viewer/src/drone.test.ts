import assert from "node:assert/strict";
import { test } from "node:test";
import { DRONE_SPEED, SLOW, droneStep } from "./drone.ts";

const close = (a: number[], b: number[]) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} != ${b}`));
const step = (keys: string[], yaw = 0, pitch = 0) => droneStep(new Set(keys), yaw, pitch, 1);

test("W flies where the camera looks, A/D sideways, Space/Q straight up and down", () => {
  close(step(["KeyW"]), [0, 0, -DRONE_SPEED]); // yaw 0 looks down -z
  close(step(["KeyW"], Math.PI / 2), [-DRONE_SPEED, 0, 0]);
  close(step(["KeyW"], 0, Math.PI / 2), [0, DRONE_SPEED, 0]); // looking straight up climbs
  close(step(["KeyD"]), [DRONE_SPEED, 0, 0]);
  close(step(["KeyA"], 0, 1), [-DRONE_SPEED, 0, 0]); // pitch does not tilt sideways moves
  close(step(["Space"], 0, 1), [0, DRONE_SPEED, 0]);
  close(step(["KeyQ"]), [0, -DRONE_SPEED, 0]);
});

test("Shift slows down, diagonals keep the speed, nothing or opposite keys stay put", () => {
  close(step(["KeyW", "ShiftLeft"]), [0, 0, -DRONE_SPEED * SLOW]);
  assert.ok(Math.abs(Math.hypot(...step(["KeyW", "KeyD", "KeyE"])) - DRONE_SPEED) < 1e-9);
  close(step([]), [0, 0, 0]);
  close(step(["KeyW", "KeyS"]), [0, 0, 0]);
  close(step(["ShiftLeft"]), [0, 0, 0]);
  close(droneStep(new Set(["KeyW", "ShiftLeft"]), 0, 0, 1, 500), [0, 0, -500 * SLOW]); // wheel speed, still slowed by Shift
});
