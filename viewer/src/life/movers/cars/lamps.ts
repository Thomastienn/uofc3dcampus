// Lamps of the moving cars: glowing quads on each kind's lamp anchors ("lamps" in models/_vehicles/variants.json, written by
// models/_vehicles/lamps.py), one instanced mesh per colour for every kind. As on a real car: brake lights by day; after dusk the
// headlights and tail lamps come on by themselves, the tails dim (about a fifth of a brake light's 60+ cd) and braking brightens
// them; glow.ts adds their glare and the headlight pools. Unlit lamps are zero-scaled, as traffic.ts hides cars.
import * as THREE from "three";
import { NO_AO } from "../../../post.ts";
import { carGlow, hide, rigid } from "./glow.ts";

/** One side's anchors in the car's frame (front +z, driver's left +x; the right side mirrors), m: tail [x_in, x_out, y0, y1, z]
 *  the tail-lamp rect on the rear face, front [x, y, z] the front corner. */
export interface Lamps { tail: number[]; front: number[] }

const PROUD = 0.01; // m off the model's own lamp faces; the amber sits on the red
const HZ = 1.5, DUTY = 0.55; // blinker rate, share of each period lit
const SIG = 0.12; // m: side of a blinker square
const RED = new THREE.Color(1, 0.04, 0.02), WHITE = new THREE.Color(1, 0.94, 0.84); // low beams a touch warm
const TAIL = 0.3; // tail lamp lit at night, of a brake light
const HW = 0.26, HH = 0.12; // m: a headlight quad, inboard of the front blinker
const GLARE = { head: 1.4, tail: 0.8 }; // m: glare radius

/** Whether car slot's lights are on at night level n (night.ts): each car's light sensor trips at its own point in dusk. */
export const lampsOn = (slot: number, n: number) => n > 0.1 + 0.3 * ((slot * 0.618034) % 1);

/** Whether a blinker is lit at t (s). */
export const blinkOn = (t: number) => (((t * HZ) % 1) + 1) % 1 < DUTY;

/** Lamps for up to `capacity` cars. place() sets car slot's lamps each frame: kind indexes anchors, m is the car's matrix,
 *  brake 0 (off) .. 1 (hard), blink -1 left, 0 none, 1 right, t the time (s); off(slot) hides a car's; done() after the frame's.
 *  ground(x, z) is the road height under a point, for the headlight pools; night is night.ts's dark (0 day .. 1 night). */
export function carLamps(anchors: Lamps[], capacity: number, ground: (x: number, z: number) => number, night: { value: number }) {
  const mesh = (color: THREE.Color) => {
    const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, 2 * capacity);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; // its instances move off any fixed bounds
    im.layers.set(NO_AO); // tiny glowing lamp quads do not cast ambient occlusion
    im.instanceMatrix.array.fill(0); // none drawn till placed
    return im;
  };
  // red: per-instance brightness; tail [slot*2 + 0 left, +1 right]; amber [slot*2 + 0 rear, +1 front]
  const red = mesh(new THREE.Color(1, 1, 1)), amber = mesh(new THREE.Color(1, 0.55, 0.05)), white = mesh(WHITE);
  red.setColorAt(0, RED); // makes the instance colours
  // each uploads only on frames that changed it (the headlights' 115 KB never by day)
  const R = red.instanceMatrix, A = amber.instanceMatrix, W = white.instanceMatrix, RC = red.instanceColor!.array;
  // glare [slot*4 + 0/1 head left/right, +2/3 tail]
  const glow = carGlow(4 * capacity, capacity, ground, night);
  const hideLit = (a: THREE.InstancedBufferAttribute, i: number) => a.array[16 * i + 15] && (hide(a.array, i), (a.needsUpdate = true));
  // slots with a lamp drawn bar the blinkers: an unlit car is hidden once, not every frame
  const lit = new Uint8Array(capacity);
  const dim = (slot: number) => {
    lit[slot] = 0;
    for (const i of [2 * slot, 2 * slot + 1]) hideLit(R, i), hideLit(W, i);
    glow.off(slot);
  };
  const group = new THREE.Group().add(red, amber, white, glow.group);
  /** Quad at (x, y, z) of w x h in the car's frame, times the car's matrix m, into instance i of a. */
  const put = (a: THREE.InstancedBufferAttribute, i: number, m: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number) =>
    (rigid(a.array, i, m, x, y, z, w, h, 1), (a.needsUpdate = true));
  return {
    group,
    place(kind: number, slot: number, m: THREE.Matrix4, brake: number, blink: number, t: number) {
      const [xi, xo, y0, y1, zt] = anchors[kind].tail, [fx, fy, fz] = anchors[kind].front;
      const w = xo - xi, h = y1 - y0, on = lampsOn(slot, night.value);
      const tail = Math.max(brake > 0 ? 0.5 + 0.5 * Math.min(1, brake) : 0, on ? TAIL : 0), hx = fx - HW / 2 - 0.01;
      if (!on && !tail) {
        if (lit[slot]) dim(slot);
      } else {
        lit[slot] = 1; // tail > 0 here: on keeps it at TAIL or more
        for (let s = 0; s < 2; s++) {
          const k = s ? -1 : 1, tx = k * (xi + w / 2), ty = y0 + h / 2, i = 2 * slot + s;
          put(R, i, m, tx, ty, zt - PROUD, w, h), (RC[3 * i] = RED.r * tail), (RC[3 * i + 1] = RED.g * tail), (RC[3 * i + 2] = RED.b * tail);
          if (on) put(W, i, m, k * hx, fy, fz + PROUD, HW, HH);
          else hideLit(W, i);
          glow.glare(4 * slot + s, m, k * hx, fy, fz + PROUD, GLARE.head, 1, WHITE, on ? 1 : 0);
          glow.glare(4 * slot + 2 + s, m, tx, ty, zt - PROUD, GLARE.tail, -1, RED, 1.6 * tail);
        }
        glow.beam(slot, m, fz, on);
      }
      if (!blink || !blinkOn(t)) return void (hideLit(A, 2 * slot), hideLit(A, 2 * slot + 1));
      const x = -Math.sign(blink), bw = Math.min(SIG, w), bh = Math.min(SIG, h); // left (-1) is +x
      put(A, 2 * slot, m, x * (xo - bw / 2), y0 + h / 2, zt - 2 * PROUD, bw, bh);
      put(A, 2 * slot + 1, m, x * fx, fy, fz + 2 * PROUD, SIG, SIG);
    },
    off(slot: number) {
      if (lit[slot]) dim(slot);
      hideLit(A, 2 * slot), hideLit(A, 2 * slot + 1);
    },
    done() {
      glow.done();
      red.instanceColor!.needsUpdate = true;
    },
  };
}
