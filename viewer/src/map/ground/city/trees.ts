// The trees of Calgary round campus on High, past the ones dressing.ts plants: every crown LiDAR found (scripts/fetch_city_land.py), at its place and height, near ones
// round and ragged, far ones a lump of a few faces. Their colours and seasons are the near trees' (life/nature/trees.ts).
import * as THREE from "three";
import { afterNormal, fragDecl, world } from "../../../life/glsl.ts";
import { patch, surface } from "../../../life/hooks.ts";
import { LEAF_GLSL } from "../../../life/nature/kinds.ts";
import { MELT, MELTED, meltU, seasonU } from "../../../life/nature/trees.ts";
import { SNOW } from "../../../life/winter/snow.ts";
import { blockMeshes, readBlocks, type Shape } from "./blocks.ts";

/** m: nearer than this a tree is round and has a trunk; past it, a lump of ten faces. */
const ROUND = 700;
/** A crown 1 m wide each way: its foot at 0, rings up it (the shader sets how high and how wide) and its top at 1; a trunk's two ends at -2 and -1. */
function shape(): Shape {
  const pos: number[] = [], index: number[] = [];
  const ring = (n: number, y: number, r = 1) => {
    for (let k = 0; k < n; k++) pos.push(r * Math.cos((k / n) * 2 * Math.PI), y, r * Math.sin((k / n) * 2 * Math.PI));
    return pos.length / 3 - n;
  };
  const band = (n: number, low: number, high: number) => {
    for (let k = 0; k < n; k++) index.push(low + k, high + k, low + ((k + 1) % n), high + k, high + ((k + 1) % n), low + ((k + 1) % n));
  };
  const crown = (n: number, ys: number[]) => {
    const rings = [0, ...ys, 1].map((y) => ring(n, y, y % 1 ? 1 : 0));
    rings.slice(1).forEach((high, k) => band(n, rings[k], high));
  };
  crown(7, [0.25, 0.5, 0.75]);
  band(3, ring(3, -2), ring(3, -1));
  const near = index.length;
  crown(5, [0.5]);
  const at = new THREE.Float32BufferAttribute(pos, 3);
  return { g: new THREE.BufferGeometry().setAttribute("position", at).setAttribute("normal", at).setIndex(index), near, within: ROUND };
}

function material() {
  const m = surface(new THREE.MeshLambertMaterial());
  patch(m, "cityTrees", (s) => {
    world(s);
    Object.assign(s.uniforms, seasonU, meltU);
    fragDecl(s, LEAF_GLSL, "uniform float lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh;", "varying vec4 vMelt;");
    s.vertexShader = s.vertexShader.replace("#include <common>", "attribute vec4 cityAt, cityOwn; // x, z, ground, height (quarter m); radius (dm), 1 a conifer\nvarying vec3 vCrown; // how high in it, 1 a conifer, its own number\n#include <common>\n" + MELT)
      .replace("#include <beginnormal_vertex>", `float crownNo = fract(sin(dot(cityAt.xy, vec2(12.9898, 78.233))) * 43758.5453), pine = cityOwn.y;
      vCrown = vec3(position.y, pine, crownNo);
      vMelt = lifeMelt(cityAt.xy * 0.25);
      vec3 objectNormal = vec3(position.x, pine > 0.5 ? 0.35 : 1.6 * position.y - 0.5, position.z);`)
      .replace("#include <begin_vertex>", `// no two the same: each side of a crown bulges by itself
      float bulge = 0.8 + 0.45 * fract(sin(dot(position.xz + position.y, vec2(91.7, 37.1)) + crownNo * 50.0) * 437.5), v = position.y;
      // height and width up the crown: a ball, widest at its middle, or a cone, widest near its foot
      float rise = pine > 0.5 ? (v < 0.5 ? mix(0.08, 0.16, v * 2.0) : mix(0.16, 1.0, v * 2.0 - 1.0)) : mix(0.12, 1.0, v) + (v == 0.5 ? 0.2 * (bulge - 1.0) : 0.0);
      float wide = v == 0.5 ? 1.0 : pine > 0.5 ? (v < 0.5 ? 0.85 : 0.45) : 0.8;
      if (v < 0.0) rise = v < -1.5 ? -0.02 : 0.3, bulge = 1.0, wide = 0.15;
      vec3 transformed = vec3(cityAt.x * 0.25, cityAt.z * 0.1, cityAt.y * 0.25) + vec3(position.x, 0.0, position.z) * wide * bulge * cityOwn.x * (pine > 0.5 ? 0.07 : 0.1) + vec3(0.0, rise * cityAt.w * 0.25, 0.0);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCrown;").replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#define lifeSnow 0.0 // these have a snow of their own");
    afterNormal(s, `
      float near = 1.0 - smoothstep(${(ROUND * 0.6).toFixed(1)}, ${ROUND.toFixed(1)}, length(vViewPosition)), tuft = 0.5;
      if (near > 0.0 && vCrown.x >= 0.0) { // leafy, not smooth: ragged where its side turns away, and in lit and dark tufts
        vec2 at = vLifeW.xz * 0.11 + vLifeW.y * vec2(0.09, -0.07);
        tuft = mix(0.5, clamp(0.5 + 2.6 * (lifeN(at).r - 0.5) + 2.4 * (lifeN(at * 3.1).g - 0.5), 0.0, 1.0), near);
        if (abs(dot(normal, normalize(vViewPosition))) < 1.1 * near * (1.0 - tuft) - 0.1) discard;
        normal = normalize(normal + (tuft - 0.5) * 1.2 * near * normalize(vViewPosition + vec3(0.0, 9.0, 0.0)));
      }
      float needle = step(0.5, vCrown.y);
      vec3 leaf = lifeTrueLeaf(mix(mix(vec3(0.045, 0.085, 0.03), vec3(0.075, 0.11, 0.035), vCrown.z), vec3(0.035, 0.065, 0.045), needle), needle);
      if (lifeTreeOn > 0.0) {
        float late = fract(vCrown.z * 13.7), soft = 1.0 - needle;
        leaf = mix(leaf, mix(vec3(0.5, 0.34, 0.02), vec3(0.46, 0.24, 0.02), late), clamp(lifeGold * 1.7 - 0.45 * late, 0.0, 1.0) * soft);
        leaf = mix(leaf, vec3(0.27, 0.39, 0.05), 0.8 * lifeFresh * soft);
        leaf = mix(leaf, vec3(0.13, 0.105, 0.085), clamp(lifeDrop * 1.4 - 0.4 * late, 0.0, 1.0) * soft); // bare twigs
        leaf = mix(leaf, ${SNOW}, lifeSnowy * needle * 0.55 * smoothstep(0.1, 0.9, vCrown.x));
      }
      diffuseColor.rgb = vCrown.x < 0.0 ? vec3(0.09, 0.07, 0.055) : leaf * mix(0.3, 0.85, vCrown.x) * (0.35 + 1.3 * tuft); // less sky the lower in the crown
      ${MELTED("step(0.0, vCrown.x)")}`);
  });
  return m;
}

/** The trees of the file as meshes, standing at y. */
export const cityTrees = (file: ArrayBuffer, y: (x: number, z: number) => number) =>
  blockMeshes(readBlocks(file, 6, y, (v, o) => {
    const h = v.getUint8(o + 4), r = v.getUint8(o + 5);
    return { own: [h, r & 127, r >> 7, 0, 0], high: h / 4, size: h / 4 };
  }), shape(), material(), "city trees");
