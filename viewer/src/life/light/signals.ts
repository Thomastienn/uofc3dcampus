// Traffic signals cycle: each junction runs its north-south and east-west heads in opposite phases, with walk, flashing and
// solid hands on the ped heads. Lenses are found by their key vertex colours (models/_props/props_traffic.py LENS) and lit in
// the shader, so no per-copy work. On high the clock runs; on medium and low (and under reduced motion) it stays at 0, and
// the junctions' own offsets still leave a mix of reds and greens.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { INSTANCE } from "../glsl.ts";
import { onDressed, patch } from "../hooks.ts";
import { AMBER, CYCLE, GREEN, junctions } from "./junctions.ts";

/** Ped walk and flashing hand, s: they end inside the green (junctions.ts), the hand stays solid from then on. */
const WALK = 7, FLASH = 15;
const MAX = 64; // shortcut: junctions past 64 take the nearest kept one's offset; raise MAX (and the uniform array) if the map grows

/** The junctions the lenses run on, for the cars to stop at (movers/cars/traffic.ts); n counts the changes. */
export const lights = { js: [] as number[][], n: 0 };
const timeU = { value: 0 }, countU = { value: 0 };
const juncU = { value: Array.from({ length: MAX }, () => new THREE.Vector3()) };
const LIT = "vec3(1.0, 0.04, 0.02) * 3.0, vec3(1.0, 0.42, 0.02) * 3.0, vec3(0.05, 1.0, 0.55) * 2.5, vec3(1.0, 0.3, 0.04) * 2.5, vec3(0.85, 0.92, 1.0) * 2.0";

const vert = /* glsl */ `
vCfSig = vec4(0.0);
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
{
  // the lens keys, unlit and darker than every other colour on these models: 1 red, 2 amber, 3 green, 4 hand, 5 walking person
  vec3 c = vColor.rgb;
  float m = max(c.r, max(c.g, c.b));
  vec3 n = c / max(m, 1e-4);
  int k = m > 0.3 ? 0 : c.r >= m && n.b < 0.1 ? (n.g < 0.11 ? 1 : n.g < 0.32 ? 4 : n.g < 0.6 ? 2 : 0)
    : c.g >= m && n.r < 0.15 ? 3 : c.b >= m && n.r < 0.5 ? 5 : 0;
  if (k > 0) {${INSTANCE}
    // north-south facing lenses run on the clock, east-west ones half a cycle on; the clock is the nearest junction's
    vec3 f = mat3(modelMatrix) * mat3(lifeI) * objectNormal;
    float off = 0.0, d = 1e9;
    for (int i = 0; i < ${MAX}; i++) {
      if (i >= cfJuncN) break;
      float e = distance(lifeI[3].xz, cfJunc[i].xy);
      if (e < d) { d = e; off = cfJunc[i].z; }
    }
    float u = mod(cfSigT + off + (abs(f.x) > abs(f.z) ? ${CYCLE / 2}.0 : 0.0), ${CYCLE}.0);
    bool on = k == 1 ? u >= ${GREEN + AMBER}.0 : k == 2 ? u >= ${GREEN}.0 && u < ${GREEN + AMBER}.0 : k == 3 ? u < ${GREEN}.0
      : k == 5 ? u < ${WALK}.0 : u >= ${WALK + FLASH}.0 || (u >= ${WALK}.0 && fract(u) < 0.5);
    vec3 lit[5] = vec3[5](${LIT});
    vCfSig = vec4(on ? lit[k - 1] : vec3(0.0), 1.0);
  }
}
#endif`;

export function signals(st: Stage) {
  st.onLevel(() => void (timeU.value = 0));
  st.animate((t) => void (timeU.value = t));
  const done = new WeakSet<THREE.Material>();
  const live = new Map<string, THREE.InstancedMesh[]>();
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  onDressed((url, ims) => {
    if (!/\/(signal_mast|ped_signal)\.glb$/.test(url)) return;
    live.set(url, ims.filter((im): im is THREE.InstancedMesh => im instanceof THREE.InstancedMesh));
    // instance positions, not world ones: the shader compares lifeI[3] too, and every copy hangs off the same ground group
    const xz = [...live.values()].flat().flatMap((im) =>
      Array.from({ length: im.count }, (_, i) => (im.getMatrixAt(i, m), p.setFromMatrixPosition(m), [p.x, p.z])));
    const js = junctions(xz).slice(0, MAX);
    js.forEach(([x, z, o], i) => juncU.value[i].set(x, z, o));
    countU.value = js.length;
    Object.assign(lights, { js, n: lights.n + 1 });
    st.redraw();
    const mat = ims[0]?.material;
    if (!(mat instanceof THREE.Material) || done.has(mat)) return;
    done.add(mat);
    patch(mat, "signals", (s) => {
      Object.assign(s.uniforms, { cfSigT: timeU, cfJunc: juncU, cfJuncN: countU });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nuniform float cfSigT;\nuniform vec3 cfJunc[${MAX}];\nuniform int cfJuncN;\nvarying vec4 vCfSig;`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + vert);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vCfSig;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          if (vCfSig.a > 0.5) { diffuseColor.rgb *= 0.3; totalEmissiveRadiance += vCfSig.rgb; }`);
    });
  });
}
