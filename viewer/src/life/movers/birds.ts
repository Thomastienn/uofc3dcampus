// A few small flocks of magpie-dark birds circling over campus (frozen in mid-air, mid-flap, where the scene holds still):
// wings flap in the vertex shader, now and then they glide.
import * as THREE from "three";
import { NO_AO } from "../../post";
import type { Stage } from "../../stage";
import { patch } from "../hooks";
import { movers } from "./movers";

/** Flocks: centre x, z (m, round main campus), circle radius and height over the ground (m), birds. */
const FLOCKS = [[-150, 80, 45, 40, 7], [350, -250, 35, 55, 6], [-450, -350, 55, 32, 8]];
const SPEED = 9; // m/s

/** One bird, front local +z, ~1 m across (a magpie's span, a little over so it reads from afar): a body, a long tail and two wings; the wing tips (|x| large) are what flaps. */
function bird() {
  const v = [
    0, 0, 0.22, -0.05, 0, 0, 0.05, 0, 0, 0.05, 0, 0, -0.05, 0, 0, 0, 0, -0.12, // body
    0, 0, -0.08, -0.04, 0, -0.38, 0.04, 0, -0.38, // tail
    -0.04, 0, 0.07, -0.3, 0, -0.04, -0.04, 0, -0.06, // wings
    0.04, 0, 0.07, 0.04, 0, -0.06, 0.3, 0, -0.04,
  ];
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return g.setAttribute("normal", new THREE.Float32BufferAttribute(v.map((_, i) => +(i % 3 === 1)), 3)).scale(1.6, 1.6, 1.6);
}

export function birds(st: Stage) {
  const time = { value: 0 };
  const mat = new THREE.MeshLambertMaterial({ color: 0x15171b, side: THREE.DoubleSide });
  patch(mat, "birds", (s) => {
    s.uniforms.birdTime = time;
    // per bird phase from its instance; flapping fades out for a glide every so often
    s.vertexShader = `uniform float birdTime;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      float ph = float(gl_InstanceID) * 2.39;
      float flap = smoothstep(-0.3, 0.3, sin(birdTime * 0.45 + ph));
      transformed.y += abs(position.x) * mix(0.15, 1.4 * sin(birdTime * 13.0 + ph), flap);`);
  });
  const n = FLOCKS.reduce((a, f) => a + f[4], 0);
  const im = new THREE.InstancedMesh(bird(), mat, n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.layers.set(NO_AO);
  const m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, "YXZ");
  movers(st, "birds", (t) => {
    time.value = t;
    let i = 0;
    for (const [cx, cz, r, h, k] of FLOCKS)
      for (let j = 0; j < k; j++, i++) {
        // a loose ring: each bird its own radius, height and lag; the flock's centre drifts slowly
        const rr = r + ((j * 7) % 5) * 3, a = (t * SPEED) / r + j * 0.35;
        const x = cx + 60 * Math.sin(t * 0.011 + r) + rr * Math.cos(a), z = cz + 60 * Math.cos(t * 0.008 + h) + rr * Math.sin(a);
        // a grows toward +z (clockwise on a north-up map): heading (-sin a, cos a), the centre on its right, banked into the turn
        e.set(0, Math.atan2(-Math.sin(a), Math.cos(a)), 0.3); // roll +z drops the right wing (-x)
        m.makeRotationFromEuler(e).setPosition(x, st.y(cx, cz) + h + ((j * 3) % 4) * 2 + Math.sin(t * 0.7 + j) * 1.5, z);
        im.setMatrixAt(i, m);
      }
    im.instanceMatrix.needsUpdate = true;
  }).add(im);
}
