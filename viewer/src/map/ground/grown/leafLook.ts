// The leaves and needles of a grown tree: cut from the sheet (sheet.ts), each leaf with a tone and tilt of its own, light through them
// against the sun, and the seasons leaf by leaf. The colours of the seasons are the far crown's (life/nature/trees.ts).
import * as THREE from "three";
import { afterNormal, fragDecl, INSTANCE, world } from "../../../life/glsl.ts";
import { patch, surface } from "../../../life/hooks.ts";
import { LEAF_GLSL } from "../../../life/nature/kinds.ts";
import { PHOTO, photoU, seasonU } from "../../../life/nature/trees.ts";
import { SNOW } from "../../../life/winter/snow.ts";
import { LEAF_VERTEX, VERTEX_DECL, vertexUniforms } from "./glsl.ts";
import { DITHER, grownU } from "./band.ts";
import { flecks } from "./flecks.ts";
import { SIDE } from "./sheet.ts";
import { REACH } from "./skin.ts";

const { lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh, lifeBlossom } = seasonU;
const DECL = `uniform sampler2D grownSheet;
uniform float lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh, lifeBlossom;
varying vec4 vLeafAt, vTint;
varying float vTreeSeed, vBloom;
/** x: how much of the pixel is leaf, y: is twig, as thin as it is, z: the leaf's tone, w: its own number. */
float grownFar; // 0..1: how much smaller than its picture a card is drawn
vec4 grownCut() {
  vec4 t = texture2D(grownSheet, vLeafAt.xy);
  vec2 dx = dFdx(vLeafAt.xy) * vec2(${4 * SIDE}.0, ${2 * SIDE}.0), dy = dFdy(vLeafAt.xy) * vec2(${4 * SIDE}.0, ${2 * SIDE}.0);
  float lod = max(0.0, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)));
  grownFar = smoothstep(0.5, 2.5, lod);
  float own = fract(t.b / max(t.r, 0.05) + vLeafAt.w), leaf = t.r * (1.0 + 0.08 * lod), needle = step(0.75, vTint.a);
  // leaf by leaf, each tree at its own time (life/nature/trees.ts)
  float drop = lifeTreeOn * clamp(lifeDrop * 1.4 - 0.4 * fract(vTreeSeed * 13.7), 0.0, 1.0) * (1.0 - needle);
  if (drop > 0.0 && (drop >= 0.999 || own < drop)) leaf = 0.0;
  // sharp up close; one thinner than a pixel covers part of it
  float twig = mix(clamp((t.a - 0.5) * 2.0 + 0.5, 0.0, 1.0), min(1.0, 1.7 * t.a), smoothstep(0.2, 1.2, lod));
  return vec4(leaf, twig, t.g / max(t.r, 0.05), own);
}`;
const vertex = (s: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(s.uniforms, vertexUniforms);
  s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n#define REACH ${REACH.toFixed(1)}\n${VERTEX_DECL}\nattribute vec4 reach, leafAt, tint;\nattribute float bloom;\nvarying vec4 vLeafAt, vTint;\nvarying float vBloom;`)
    .replace("#include <begin_vertex>", `${LEAF_VERTEX}\nvLeafAt = leafAt;\nvTint = tint;\nvBloom = bloom;`);
};

export function leafShadows(sheet: THREE.Texture) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    vertex(s);
    Object.assign(s.uniforms, { grownSheet: { value: sheet }, lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh, lifeBlossom });
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${DECL}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nvec4 cut = grownCut();\nif (cut.x < 0.5 && cut.y < 0.3) discard;");
    flecks(s);
  };
  return m;
}

export function leafMaterial(sheet: THREE.Texture) {
  const m = surface(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  patch(m, "leaves", (s) => {
    world(s);
    vertex(s);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${PHOTO}`)
      .replace("vBloom = bloom;", `vBloom = bloom;\n{ ${INSTANCE}\n  vPhoto = lifePhoto((modelMatrix * lifeI[3]).xz); }`);
    Object.assign(s.uniforms, photoU, grownU, { grownSheet: { value: sheet }, lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh, lifeBlossom });
    fragDecl(s, DECL, DITHER, LEAF_GLSL, "varying vec3 vPhoto;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>
      #define lifeSnow 0.0 // these have a snow of their own (life/winter/snow.ts whitens whatever faces up)
      float leafThrough = 0.0;
      void RE_Direct_Leaf(const in IncidentLight sun, const in vec3 at, const in vec3 n, const in vec3 view, const in vec3 coat, const in LambertMaterial material, inout ReflectedLight light) {
        float nl = dot(n, sun.direction);
        vec3 lit = RECIPROCAL_PI * sun.color * material.diffuseColor;
        light.directDiffuse += saturate(nl) * lit;
        // light through the leaf: from behind it, and strongest looking at the sun
        light.directDiffuse += leafThrough * lit * vec3(1.0, 1.1, 0.6) *(0.4 * clamp(0.4 - 0.6 * nl, 0.0, 1.0) + 0.3 * pow(saturate(-dot(view, sun.direction)), 3.0));
        // and what the leaves above let through, where the shadow map says none
        light.directDiffuse += 0.15 * leafThrough * RECIPROCAL_PI * directionalLights[0].color * material.diffuseColor * vec3(1.05, 1.2, 0.5);
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Leaf`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 1.25;")
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      vec4 cut = grownCut();
      vec3 facing = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
      // a card seen from its edge would be a straight line in the sky
      cut.xy *= smoothstep(0.05, 0.2, abs(dot(facing, normalize(vViewPosition))));
      // sharp up close. Leaves smaller than a pixel cover a part of it, drawn in that part of the frames: cut at a half, a far spray was one blob
      float blade = mix(clamp((cut.x - 0.5) / max(fwidth(cut.x), 1e-3) + 0.5, 0.0, 1.0), min(vTint.a > 0.75 ? cut.x * cut.x : cut.x, 1.0), grownFar); // needles let more through
     
      if (max(blade, cut.y) <= grownDither()) discard;
      bool twig = blade < cut.y;`);
    afterNormal(s, `
      normal = normalize(vNormal);
      float needle = step(0.75, vTint.a), fruit = step(0.25, vTint.a) * (1.0 - needle), tone = cut.z, own = cut.w;
      // each leaf at a tilt of its own
      normal = normalize(normal + (needle > 0.5 ? 0.3 : 0.55) * vec3(cos(own * 6.283), sin(own * 6.283), 0.0));
      vec3 leaf = vTint.rgb * vTint.rgb;
      if (leaf.r > leaf.g && fruit < 0.5) leaf = leaf * vec3(1.2, 1.35, 1.4) + 0.008;
      leaf = lifeTrueLeaf(leaf, needle);
      float g = dot(leaf, vec3(0.2126, 0.7152, 0.0722));
      leaf = mix(vec3(g), leaf, needle > 0.5 ? 0.65 : 0.6) * (needle > 0.5 ? 0.98 : 1.0) * mix(vec3(0.9, 0.95, 0.92), vec3(1.04, 1.04, 0.9), vTreeSeed);
      if (vTint.g >= vTint.r) leaf *= needle > 0.5 ? vPhoto.ggg : vPhoto;
      leaf *= mix(vec3(0.92, 0.97, 1.0), vec3(1.06, 1.03, 0.8), own); // no two leaves the same green
      float n = lifeN(vLifeW.xz * 0.12 + vLifeW.y * 0.05).r;
      if (lifeTreeOn > 0.0) {
        float late = fract(vTreeSeed * 13.7), drop = clamp(lifeDrop * 1.4 - 0.4 * late, 0.0, 1.0), lum = dot(leaf, vec3(0.3, 0.59, 0.11));
        float gold = clamp(lifeGold * 1.7 - 0.45 * late - 0.25 * own, 0.0, 1.0) * (1.0 - needle) * (1.0 - fruit);
        vec3 fall = vTreeSeed > 0.9 ? vec3(0.58, 0.1, 0.025) : mix(vec3(0.8, 0.55, 0.03), vec3(0.75, 0.38, 0.03), vTreeSeed * vTreeSeed);
        fall = mix(fall * clamp(lum * 3.5, 0.8, 1.2), vec3(0.33, 0.12, 0.03), 0.5 * drop);
        leaf = mix(leaf, fall * 0.62, gold); // as bright as a turned aspen leaf measures (kinds.ts LEAF_GLSL)
        leaf = mix(leaf, vec3(0.43, 0.62, 0.08) * clamp(lum * 3.5, 0.85, 1.2), lifeFresh * 0.8 * (1.0 - needle) * (1.0 - fruit));
        if (lifeBlossom > 0.0 && vBloom > 0.5) {
          float b = own + 0.6 * (n - 0.5), f = max(fruit, smoothstep(0.0, 0.1, b - mix(1.1, 0.3, lifeBlossom)));
          leaf = mix(leaf, vBloom < 1.5 ? vec3(0.85, 0.36, 0.49) : vec3(0.92, 0.91, 0.84), f * min(1.0, 2.0 * lifeBlossom));
        }
      }
      // berries stay green until the leaves turn
      if (fruit > 0.5) leaf = mix(vec3(0.13, 0.19, 0.05), leaf, min(1.0, 3.0 * lifeGold));
      float deep = mix(0.42, 1.15, vLeafAt.z); // less sky the deeper in the crown
      // a spray is a puff of leaves, not a card: its foot lies in the shade of its tip, and its sides turn away
      vec2 spot = fract(vLeafAt.xy * vec2(4.0, 2.0)) - vec2(0.5, 0.0);
      deep *= mix(0.62, 1.18, smoothstep(0.0, 0.85, spot.y));
      vec3 ax = dFdx(vViewPosition), ay = dFdy(vViewPosition);
      vec2 ux = dFdx(vLeafAt.xy), uy = dFdy(vLeafAt.xy);
      vec3 across = (ay * ux.y - ax * uy.y) * sign(ux.x * uy.y - uy.x * ux.y); // the way the picture's width runs over the card
      normal = normalize(normal + 1.1 * spot.x * normalize(across + 1e-9));
      leaf *= mix(0.45, 1.3, tone) * deep * mix(0.8 + 0.5 * vLeafAt.w, 1.05, 0.7 * grownFar); // a spray in and one out of the light, one crown from afar
      leafThrough = (needle > 0.5 ? 0.6 : 1.8) * (0.42 + 0.9 * tone) * (1.0 - fruit);
      if (twig) leaf = vec3(0.17, 0.135, 0.105) * mix(0.7, 1.1, vLeafAt.z), leafThrough = 0.0, normal = normalize(vNormal);
      if (lifeSnowy > 0.0) {
        float top = inverseTransformDirection(facing, viewMatrix).y; // over 0: the eye sees this spray from above
        // in clumps: the wind and its own weight clear the rest, and a spruce in January is more green than white
        float lies = needle > 0.5 && !twig ? smoothstep(-0.6, 0.35, top) * 0.85 * smoothstep(0.42, 0.72, 0.45 * tone + 0.5 * vLeafAt.z + 1.6 * (n - 0.5)) : twig && needle < 0.5 ? 0.5 * smoothstep(0.35, 0.75, own + 0.5 * vLeafAt.z - 0.2) : 0.0;
        leaf = mix(leaf, ${SNOW} * mix(0.75, 1.0, tone), lifeSnowy * lies);
        leafThrough *= 1.0 - lies;
      }
      diffuseColor.rgb = leaf;`);
  });
  return m;
}
