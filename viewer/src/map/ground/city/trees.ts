// The trees of Calgary round campus on High, past the ones dressing.ts plants: every crown LiDAR found (scripts/fetch_city_land.py), at its place and height, as a
// lump of a few faces, as none is over some 20 pixels high. Their colours and seasons are the near trees' (life/nature/trees.ts).
import * as THREE from "three";
import { afterNormal, fragDecl, world } from "../../../life/glsl.ts";
import { patch, surface } from "../../../life/hooks.ts";
import { LEAF_GLSL } from "../../../life/nature/kinds.ts";
import { seasonU } from "../../../life/nature/trees.ts";
import { SNOW } from "../../../life/winter/snow.ts";
import { blockMeshes, readBlocks } from "./blocks.ts";

const SIDES = 6;
/** A crown 1 m wide each way and 1 m high: its foot, its widest (the shader sets how high) and its top. */
function shape() {
  const pos = [0, 0, 0], index: number[] = [];
  for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * 2 * Math.PI, next = ((k + 1) % SIDES) + 1;
    pos.push(Math.cos(a), 0.5, Math.sin(a));
    index.push(0, k + 1, next, SIDES + 1, next, k + 1);
  }
  const at = new THREE.Float32BufferAttribute([...pos, 0, 1, 0], 3);
  return new THREE.BufferGeometry().setAttribute("position", at).setAttribute("normal", at).setIndex(index);
}

function material() {
  const m = surface(new THREE.MeshLambertMaterial());
  patch(m, "cityTrees", (s) => {
    world(s);
    Object.assign(s.uniforms, seasonU);
    fragDecl(s, LEAF_GLSL, "uniform float lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh;");
    s.vertexShader = s.vertexShader.replace("#include <common>", "attribute vec4 cityAt, cityOwn; // x, z, ground, height (quarter m); radius (dm), 1 a conifer\nvarying vec3 vCrown; // how high in it, 1 a conifer, its own number\n#include <common>")
      .replace("#include <beginnormal_vertex>", `float crownNo = fract(sin(dot(cityAt.xy, vec2(12.9898, 78.233))) * 43758.5453), pine = cityOwn.y;
      vCrown = vec3(position.y, pine, crownNo);
      vec3 objectNormal = vec3(position.x, pine > 0.5 ? 0.35 : 1.6 * position.y - 0.5, position.z);`)
      .replace("#include <begin_vertex>", `// no two the same: each side of a crown bulges by itself
      float bulge = 0.8 + 0.45 * fract(sin(dot(position.xz, vec2(91.7, 37.1)) + crownNo * 50.0) * 437.5), rise = position.y == 0.5 ? (pine > 0.5 ? 0.16 : 0.5 + 0.2 * (bulge - 1.0)) : mix(0.08, 1.0, position.y);
      vec3 transformed = vec3(cityAt.x * 0.25, cityAt.z * 0.1, cityAt.y * 0.25) + vec3(position.x, 0.0, position.z) * bulge * cityOwn.x * (pine > 0.5 ? 0.07 : 0.1) + vec3(0.0, rise * cityAt.w * 0.25, 0.0);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCrown;").replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#define lifeSnow 0.0 // these have a snow of their own");
    afterNormal(s, `
      float needle = step(0.5, vCrown.y);
      vec3 leaf = lifeTrueLeaf(mix(mix(vec3(0.045, 0.085, 0.03), vec3(0.075, 0.11, 0.035), vCrown.z), vec3(0.035, 0.065, 0.045), needle), needle);
      if (lifeTreeOn > 0.0) {
        float late = fract(vCrown.z * 13.7), soft = 1.0 - needle;
        leaf = mix(leaf, mix(vec3(0.5, 0.34, 0.02), vec3(0.46, 0.24, 0.02), late), clamp(lifeGold * 1.7 - 0.45 * late, 0.0, 1.0) * soft);
        leaf = mix(leaf, vec3(0.27, 0.39, 0.05), 0.8 * lifeFresh * soft);
        leaf = mix(leaf, vec3(0.13, 0.105, 0.085), clamp(lifeDrop * 1.4 - 0.4 * late, 0.0, 1.0) * soft); // bare twigs
        leaf = mix(leaf, ${SNOW}, lifeSnowy * needle * 0.55 * smoothstep(0.1, 0.9, vCrown.x));
      }
      diffuseColor.rgb = leaf * mix(0.3, 0.85, vCrown.x); // less sky the lower in the crown`);
  });
  return m;
}

/** The trees of the file as meshes, standing at y. */
export const cityTrees = (file: ArrayBuffer, y: (x: number, z: number) => number) =>
  blockMeshes(readBlocks(file, 6, y, (v, o) => {
    const h = v.getUint8(o + 4), r = v.getUint8(o + 5);
    return { own: [h, r & 127, r >> 7, 0, 0], high: h / 4, size: h / 4 };
  }), shape(), material(), "city trees");
