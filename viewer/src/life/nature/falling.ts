// Leaves falling from the broadleaf crowns while they shed (October, thickest mid-month), on every level but very low: a few
// thousand leaves round the camera's focus, each letting go where the leaf map (leafmap.ts) says crowns stand, tumbling and
// drifting downwind on the way down, then letting go again elsewhere. All in the vertex shader off one time uniform: no work per
// leaf on the CPU. Where the scene holds still (low) they hang frozen mid-air.
import * as THREE from "three";
import { cutOut } from "../../explore/indoor/carve";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { NO_AO } from "../../post";
import type { Stage } from "../../stage";
import { bare } from "../clock";
import { lookDate, onClock } from "../hooks";
import { movers } from "../movers/movers";
import { autumn } from "./kinds";
import { leafBoxU, leafMapU } from "./leaves";

const N = 2000;
/** m: the square round the focus the leaves fall in (they fade out toward its edge). */
const BOX = 80;
/** Scene seconds; the focus's ground (x, ground y, z); how thick the fall is 0..1. */
const timeU = { value: 0 }, atU = { value: new THREE.Vector3() }, fallU = { value: 0 };

/** One leaf, 9 cm, folded a little along its midrib, lying in xz: stem to tip along z. */
function leafGeometry() {
  const g = new THREE.InstancedBufferGeometry();
  const L = 0.09, W = 0.035, F = 0.008;
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -L / 2, W, F, 0, 0, 0, L / 2, -W, F, 0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const seed = new Float32Array(N * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute("fallSeed", new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = N;
  return g;
}

const VERTEX = `
  // this fall of this leaf: how far down u 0..1, its own randoms h
  float fT = 6.0 + 5.0 * fallSeed.w, fC = fallT / fT + fallSeed.z, fK = floor(fC), u = fC - fK;
  vec4 h = fract(sin(vec4(fK, fK * 1.31, fK * 1.73, fK * 2.11) + fallSeed * 91.7) * 43758.5453);
  // where it let go: anywhere in a BOX square that tiles the world, the copy round the focus
  vec2 w0 = (h.xy + fallSeed.yx) * ${BOX.toFixed(1)};
  vec2 start = fallAt.xz + mod(w0 - fallAt.xz + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
  vec4 crowns = texture2D(lifeLeafMap, (start - lifeLeafBox.xy) * lifeLeafBox.zw);
  float t = u * fT;
  // drifting downwind 0.5-1.5 m/s, swinging side to side as it rocks
  vec2 xz = start + vec2(0.92, 0.39) * t * (0.5 + fallSeed.x) + 0.4 * vec2(sin(t * 1.9 + 6.28 * h.x), cos(t * 1.6 + 6.28 * h.y));
  vec3 fAt = vec3(xz.x, fallAt.y + (3.0 + 8.0 * h.z) * (1.0 - u) + 0.12 * sin(t * 3.7 + 6.28 * h.w), xz.y);
  // only under the crowns (the near spread), as many as the season sheds, grown in at the top, gone at the ground and the edge
  float fS = step(h.w, (crowns.r + 0.4 * crowns.g) * fallOn) * smoothstep(0.0, 0.04, u) * (1.0 - smoothstep(0.97, 1.0, u))
    * (1.0 - smoothstep(0.3, 0.5, distance(xz, fallAt.xz) / ${BOX.toFixed(1)}));
  // tumbling about an axis of its own
  vec3 ax = normalize(vec3(h.x - 0.5, 0.4, h.y - 0.5));
  float ang = t * (2.0 + 4.0 * fallSeed.w) + 6.28 * h.z, ca = cos(ang), sa = sin(ang);
  mat3 fR = mat3(ca) + sa * mat3(0.0, ax.z, -ax.y, -ax.z, 0.0, ax.x, ax.y, -ax.x, 0.0) + (1.0 - ca) * outerProduct(ax, ax);
  // aspen gold to amber, some rust, a few brown
  vFallCol = fallSeed.y < 0.5 ? mix(vec3(0.8, 0.52, 0.06), vec3(0.72, 0.36, 0.04), fallSeed.x)
    : fallSeed.y < 0.8 ? vec3(0.6, 0.25, 0.04) : fallSeed.y < 0.9 ? vec3(0.5, 0.1, 0.03) : vec3(0.32, 0.17, 0.06);`;

function material() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fallT: timeU, fallAt: atU, fallOn: fallU, lifeLeafMap: leafMapU, lifeLeafBox: leafBoxU });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        uniform float fallT, fallOn;
        uniform vec3 fallAt;
        uniform sampler2D lifeLeafMap;
        uniform vec4 lifeLeafBox;
        attribute vec4 fallSeed;
        varying vec3 vFallCol;`)
      .replace("#include <beginnormal_vertex>", `${VERTEX}\nvec3 objectNormal = fR * normal;`)
      .replace("#include <begin_vertex>", "vec3 transformed = fAt + fR * (position * fS);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFallCol;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vFallCol;");
  };
  cutOut(m);
  return m;
}

export function falling(st: Stage) {
  const mesh = new THREE.Mesh(leafGeometry(), material());
  mesh.frustumCulled = false; // placed in the shader
  mesh.layers.set(NO_AO);
  mesh.userData.moves = true; // for over.ts
  const f = st.controls.target;
  movers(st, "trees", (t) => {
    timeU.value = t;
    atU.value.set(f.x, st.y(f.x, f.z) + MAP_KINDS.grass.y, f.z);
  }).add(mesh);
  const set = () => {
    const d = lookDate(), drop = d.getMonth() >= 6 ? autumn(bare(d)).drop : 0;
    fallU.value = st.graphics().scenery ? 4 * drop * (1 - drop) : 0; // thickest half way down
    mesh.visible = fallU.value > 0.02;
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
}
