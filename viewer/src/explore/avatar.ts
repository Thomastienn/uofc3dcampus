import { student } from "./student.ts";

const { PI, sin, cos, min, max } = Math;
const mix = (a: number, b: number, t: number) => a + t * (b - a);

/** Ground at local y=0, forward along -Z. The caller moves and turns the root. */
export function createAvatar() {
  const { root, hips, chest, neck, bag, limbs, dispose } = student();
  let time = 0, cycle = 0, pace = 0, tuck = 0;
  let lead = 1, jumping = false;

  /** Elapsed seconds and actual horizontal speed (m/s), after collision. */
  function update(dt: number, speed: number, airborne: boolean) {
    time += dt;
    pace = mix(pace, speed, 1 - Math.exp(-15 * dt));
    const walk = min(1, pace / 1.6), run = min(1, max(0, (pace - 2.3) / 3.9));
    // One cycle is two steps. Shorten ground contact as speed rises, so
    // the planted shoe moves backwards at ground speed even in a sprint.
    const brisk = min(1, max(0, (pace - 1.6) / 0.7));
    const stride = 1.17 + 0.35 * walk + 0.38 * brisk + 1.28 * run;
    if (airborne && !jumping) lead = cos(cycle * 2 * PI) > 0 ? 1 : -1;
    jumping = airborne;
    tuck = mix(tuck, airborne ? 1 : 0, 1 - Math.exp(-16 * dt));
    if (!airborne) cycle = (cycle + dt * pace / stride) % 1;
    const stance = 0.5 - 0.1 * brisk - 0.18 * run;
    const reach = 500 * stride * stance * walk;
    const swing = cos((cycle + 0.25 - stance / 2) * 2 * PI) * walk;
    const bounce = sin(cycle * 2 * PI) ** 2;
    const height = mix(775 - walk * (32 + 69 * (1 - bounce)), 653 + 107 * sin((cycle - 0.11) * 2 * PI) ** 2, run);
    const pelvis = mix(height, 749, tuck);
    hips.position.set(0.024 * walk * sin(cycle * 2 * PI) * (1 - tuck), pelvis * 0.001, 0);
    chest.rotation.set(-0.04 - 0.15 * run - 0.07 * tuck + 0.012 * sin(time * 2), -0.15 * swing, 0.024 * swing);
    neck.rotation.set(-chest.rotation.x * 0.8, -chest.rotation.y + (1 - walk) * 0.1 * sin(time), -chest.rotation.z);
    bag.position.y = 262 + 4 * sin(time * 2) + 10 * walk * sin(cycle * 4 * PI);
    bag.rotation.x = 0.04 * swing * swing + tuck * 0.08;

    for (const { side, shoulder, elbow, hip, knee, ankle } of limbs) {
      const phase = (cycle + (side < 0 ? 0.5 : 0)) % 1;
      const ahead = side === lead;
      // Return from toe-off to heel strike on a curve with a high trailing heel.
      const t = max(0, (phase - stance) / (1 - stance));
      const travel = t === 0 ? 1 - 2 * phase / stance : -cos(t * PI) - 0.28 * sin(t * 2 * PI);
      const lift = sin(t * PI) * (1 + 0.65 * cos(t * PI)) * (85 + 160 * run) * walk;
      const roll = t === 0 ? max(0, (phase / stance - 0.66) / 0.34) : 1 - t;
      const pitch = -(0.4 + 0.45 * run) * walk * roll;
      const sole = 95 * cos(pitch) - 190 * sin(pitch);
      // Solve two equal 345 mm leg segments for the desired ankle position.
      const forward = mix(travel * reach, ahead ? 222 : -305, tuck);
      const drop = mix(pelvis - sole - lift, ahead ? 360 : 450, tuck);
      const bend = Math.acos(min(1, Math.hypot(drop, forward) / 690));
      hip.rotation.x = Math.atan2(forward, drop) + bend;
      knee.rotation.x = -2 * bend;
      ankle.rotation.x = mix(pitch, ahead ? 0.04 : -0.68, tuck) - hip.rotation.x - knee.rotation.x;
      shoulder.rotation.x = mix(-0.1 - side * swing * (0.42 + run * 0.46) - 0.35 * run, ahead ? -1.06 : 0.72, tuck);
      shoulder.rotation.z = side * (0.13 + 0.017 * sin(time * 2) + tuck * 0.45);
      elbow.rotation.x = 0.24 + walk * 0.25 + run * 0.77 + 0.14 * tuck;
    }
  }

  update(0, 0, false);
  return { root, update, dispose };
}
