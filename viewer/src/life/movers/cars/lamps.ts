// Brake lights and blinkers of the moving cars: glowing quads on each kind's lamp anchors ("lamps" in
// models/_vehicles/variants.json, written by models/_vehicles/lamps.py), one instanced mesh per colour for every kind.
// Unlit lamps are zero-scaled, as traffic.ts hides cars.
import * as THREE from "three";
import { NO_AO } from "../../../post.ts";

/** One side's anchors in the car's frame (front +z, driver's left +x; the right side mirrors), m: tail [x_in, x_out, y0, y1, z]
 *  the tail-lamp rect on the rear face, front [x, y, z] the front corner. */
export interface Lamps { tail: number[]; front: number[] }

const PROUD = 0.01; // m off the model's own lamp faces; the amber sits on the red
const HZ = 1.5, DUTY = 0.55; // blinker rate, share of each period lit
const SIG = 0.12; // m: side of a blinker square
const RED = new THREE.Color(1, 0.04, 0.02);

/** Whether a blinker is lit at t (s). */
export const blinkOn = (t: number) => (((t * HZ) % 1) + 1) % 1 < DUTY;

/** Lamps for up to `capacity` cars. place() sets car slot's lamps each frame: kind indexes anchors, m is the car's matrix,
 *  brake 0 (off) .. 1 (hard), blink -1 left, 0 none, 1 right, t the time (s); done() after the frame's places. */
export function carLamps(anchors: Lamps[], capacity: number) {
  const mesh = (color: THREE.Color) => {
    const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, 2 * capacity);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; // its instances move off any fixed bounds
    im.layers.set(NO_AO); // tiny glowing lamp quads do not cast ambient occlusion
    for (let i = 0; i < 2 * capacity; i++) im.setMatrixAt(i, gone);
    return im;
  };
  const gone = new THREE.Matrix4().makeScale(0, 0, 0), q = new THREE.Matrix4(), o = new THREE.Matrix4(), c = new THREE.Color();
  // red: per-instance brightness; tail [slot*2 + 0 left, +1 right]; amber [slot*2 + 0 rear, +1 front]
  const red = mesh(new THREE.Color(1, 1, 1)), amber = mesh(new THREE.Color(1, 0.55, 0.05));
  for (let i = 0; i < 2 * capacity; i++) red.setColorAt(i, RED);
  const group = new THREE.Group().add(red, amber);
  /** Quad at (x, y, z) of w x h in the car's frame, times the car's matrix m, into im's instance i. */
  const put = (im: THREE.InstancedMesh, i: number, m: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number) =>
    im.setMatrixAt(i, o.multiplyMatrices(m, q.makeScale(w, h, 1).setPosition(x, y, z)));
  return {
    group,
    place(kind: number, slot: number, m: THREE.Matrix4, brake: number, blink: number, t: number) {
      const [xi, xo, y0, y1, zt] = anchors[kind].tail, [fx, fy, fz] = anchors[kind].front;
      const w = xo - xi, h = y1 - y0;
      for (const s of [0, 1]) {
        if (brake > 0) put(red, 2 * slot + s, m, (s ? -1 : 1) * (xi + w / 2), y0 + h / 2, zt - PROUD, w, h);
        else red.setMatrixAt(2 * slot + s, gone);
      }
      red.setColorAt(2 * slot, c.copy(RED).multiplyScalar(0.5 + 0.5 * Math.min(1, brake)));
      red.setColorAt(2 * slot + 1, c);
      if (!blink || !blinkOn(t)) return void (amber.setMatrixAt(2 * slot, gone), amber.setMatrixAt(2 * slot + 1, gone));
      const x = -Math.sign(blink), bw = Math.min(SIG, w), bh = Math.min(SIG, h); // left (-1) is +x
      put(amber, 2 * slot, m, x * (xo - bw / 2), y0 + h / 2, zt - 2 * PROUD, bw, bh);
      put(amber, 2 * slot + 1, m, x * fx, fy, fz + PROUD, SIG, SIG);
    },
    done() {
      red.instanceMatrix.needsUpdate = amber.instanceMatrix.needsUpdate = true;
      if (red.instanceColor) red.instanceColor.needsUpdate = true;
    },
  };
}
