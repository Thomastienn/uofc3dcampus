// Trees on every level but very low: broadleaf crowns turn gold through the fall (Calgary's aspens and ash) and drop to a sparse twiggy crown, conifers
// hold snow in winter, and every tree leans in a gusty wind. Leaves and trunk share one mesh and material, told apart by colour (kinds.ts);
// evergreens by a per-vertex flag dressing.ts sets.
import * as THREE from "three";
import { NO_AO } from "../../post";
import type { Stage } from "../../stage";
import { bare, bloom, fresh } from "../clock";
import { afterNormal, fragDecl, INSTANCE, noiseAt, world } from "../glsl";
import { lookDate, onClock, onDressed, patch, snowCover } from "../hooks";
import { SPRAY_GLSL, sprayTexture } from "../../map/ground/instancing/foliage";
import { satUniforms } from "../../map/ground/satellite";
import { autumn, LEAF_GLSL, TREE_GLSL } from "./kinds";
import { SNOW } from "../winter/snow";
import { mats } from "../../mesh";
import { DITHER, GONE, grownU } from "../../map/ground/grown/band";

/** Season edits on (1, not very low and a season to show) or off; sway on (1 once animated) or off; wind time, s. */
const onU = { value: 0 }, swayU = { value: 0 }, timeU = { value: 0 };
/** The season shown (lookDate): broadleaf gold and fallen shares (kinds.ts autumn), conifer snow (hooks.ts snowCover). */
export const goldU = { value: 0 }, dropU = { value: 0 };
const snowyU = { value: 0 };
/** Spring (clock.ts): how new the broadleaf leaves are, and the crabapple and chokecherry blossom. */
export const freshU = { value: 0 };
const blossomU = { value: 0 };
/** For the shaders of what else grows by the season (map/ground/grown/). */
export const seasonU = { lifeTreeOn: onU, lifeSway: swayU, lifeWindT: timeU, lifeGold: goldU, lifeDrop: dropU, lifeSnowy: snowyU, lifeFresh: freshU, lifeBlossom: blossomU };
/** The lean of a whole tree in the wind, where lifeI is its matrix (glsl.ts INSTANCE): sets vTreeSeed and moves `transformed`. */
export const SWAY = `vec3 base = ( modelMatrix * lifeI[ 3 ] ).xyz;
            vTreeSeed = fract( sin( dot( base.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
            float k = dot( lifeI[ 0 ].xyz, lifeI[ 0 ].xyz ); // scale squared
            float h = max( transformed.y, 0.0 ) * sqrt( k ); // m above the trunk base
            float t = lifeWindT;
            // slow gusts roll across the campus; each tree rocks at its own phase; the lean grows with height squared (~0.3 m at 15 m)
            float gust = 0.55 + 0.45 * sin( t * 0.23 + base.x * 0.003 ) * sin( t * 0.37 - base.z * 0.004 );
            float rock = 0.6 + 0.4 * sin( t * 1.6 + vTreeSeed * 6.28 );
            vec3 o = vec3( 0.92, 0.0, 0.39 ) * ( lifeSway * gust * rock * 0.0012 * h * h ); // world, downwind of a westerly
            transformed += transpose( mat3( lifeI ) ) * o / k; // into the copy's frame (rotation and uniform scale)`;
/** How the aerial's colour round a trunk at world xz p differs from its trees' on average, as Flight Simulator's trees take the photo's
 *  colour. Only the difference: the camera's own cast is no tree's colour. 1 where there is no photo or it shows no green. */
export const PHOTO = `uniform sampler2D cfSatCore; uniform float cfSatCoreOn; uniform vec4 cfSatCoreBounds;
varying vec3 vPhoto;
vec3 lifePhoto(vec2 p) {
  vec2 uv = (p - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
  if (cfSatCoreOn < 0.5 || uv != clamp(uv, 0.0, 1.0)) return vec3(1.0);
  vec3 c = textureLod(cfSatCore, uv, 4.0).rgb; // ~6 m across, a crown
  float l = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / 0.105, 0.35, 1.4), green = smoothstep(0.15, 0.4, 1.0 - c.b / max(c.g, 1e-3));
  return mix(vec3(1.0), pow(l, 0.55) * vec3(clamp(c.r / max(c.g, 1e-3) / 0.74, 0.88, 1.05), 1.0, clamp(c.b / max(c.g, 1e-3) / 0.43, 0.85, 1.1)), green);
}`;
/** The far aerial's colour round a trunk at world xz p, as the ground there takes light (map/ground/satellite.ts cfSatLit); a 1 where there is one.
 *  As in Flight Simulator, far trees fade into the photo they stand on: dark crowns on pale lots read as specks. */
export const MELT = `uniform sampler2D cfSatFar; uniform float cfSatFarOn; uniform vec4 cfSatFarBounds;
varying vec4 vMelt;
vec4 lifeMelt(vec2 p) {
  vec2 uv = (p - cfSatFarBounds.xy) / cfSatFarBounds.zw;
  return cfSatFarOn < 0.5 || uv != clamp(uv, 0.0, 1.0) ? vec4(0.0) : vec4(textureLod(cfSatFar, uv, 3.0).rgb * vec3(0.56, 0.64, 0.46), 1.0); // ~26 m across; greener than it, as a crown is
}`;
export const meltU = { cfSatFar: satUniforms.cfSatFar, cfSatFarOn: satUniforms.cfSatFarOn, cfSatFarBounds: satUniforms.cfSatFarBounds };
/** The edit for it in afterNormal, where `crown` says 1 on leaves: diffuseColor and normal go to the ground's. */
export const MELTED = (crown: string) => `{
  float melt = (${crown}) * vMelt.a * smoothstep(300.0, 1800.0, distance(cameraPosition, vLifeW)) * (1.0 - max(lifeGold, lifeSnowy));
  diffuseColor.rgb = mix(diffuseColor.rgb, vMelt.rgb, 0.6 * melt);
  normal = normalize(mix(normal, viewMatrix[1].xyz, 0.75 * melt)); // lit as that ground is
}`;
export const photoU = { cfSatCore: satUniforms.cfSatCore, cfSatCoreOn: satUniforms.cfSatCoreOn, cfSatCoreBounds: satUniforms.cfSatCoreBounds };
const PREFIX = "/models/_trees/";
let forest: THREE.Object3D | undefined;
const treeMats: THREE.Material[] = [];

/** 1 on High, where bushes stand round a hedge's strip (map/ground/planting.ts hedgerow). */
const twigsU = { value: 0 };
/** A hedge loses its leaves with the trees: its strip goes the brown of twigs, and on High one sees through it. */
const hedges = () => patch(mats.upright, "hedges", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeDrop: dropU, lifeTwigs: twigsU });
  fragDecl(s, "uniform float lifeDrop, lifeTwigs;");
  s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
    if (lifeDrop > 0.0 && vColor.g < 0.12 && vColor.g > 1.3 * vColor.r && vColor.g > 2.0 * vColor.b) {
      vec3 cell = floor(vLifeW * vec3(23.0, 9.0, 23.0));
      if (lifeTwigs > 0.5 && lifeTileHash(cell.xz + 7.0 * cell.y) < 0.6 * lifeDrop) discard;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.105, 0.085), lifeDrop);
    }`);
});

export function trees(st: Stage) {
  hedges();
  const set = () => {
    const d = lookDate(), fallen = autumn(bare(d));
    // spring's leaves come back pale and fill in steadily through May (bare() as is), gold only from July on (kinds.ts autumn
    // reads bare() both ways round the year)
    const spring = d.getMonth() < 6;
    goldU.value = spring ? 0 : fallen.gold;
    dropU.value = spring ? bare(d) : fallen.drop;
    snowyU.value = snowCover(d);
    freshU.value = fresh(d);
    blossomU.value = bloom(d);
    onU.value = st.graphics().scenery && (bare(d) > 0 || snowyU.value > 0 || fresh(d) > 0 || bloom(d) > 0) ? 1 : 0;
    // only compile discard when leaves are actually dropping, so hardware Early-Z stays on for the rest of the year
    const dropping = onU.value > 0 && dropU.value > 0;
    for (const m of treeMats) {
      const has = !!m.defines?.TREE_DROP;
      if (has === dropping) continue;
      if (dropping) (m.defines ??= {}), (m.defines.TREE_DROP = "");
      else if (m.defines) delete m.defines.TREE_DROP;
      m.needsUpdate = true;
    }
    // mostly bare: no AO or shadow, whose passes would draw the fallen crowns (the bare limbs lose theirs too)
    forest?.layers.set(onU.value && dropU.value > 0.5 ? NO_AO : 0);
    st.renderer.shadowMap.needsUpdate = true;
    swayU.value = 0;
    twigsU.value = +st.graphics().lighting;
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  st.animate((t) => void ((timeU.value = t), (swayU.value = 1)));
  const done = new WeakSet<THREE.Material>();
  onDressed((url, ims) => {
    if (url === PREFIX + "batch.glb") (forest = ims[0]), (treeMats.length = 0), set();
    const m = ims[0]?.material;
    // on very low the material is left as it was (no discard in the shader); dressing.ts makes a new one when the level changes
    if (!url.startsWith(PREFIX) || !(m instanceof THREE.Material) || done.has(m) || !st.graphics().scenery) return;
    done.add(m);
    treeMats.push(m);
    if (onU.value > 0 && dropU.value > 0) (m.defines ??= {}), (m.defines.TREE_DROP = "");
    patch(m, "trees", (s) => {
      world(s);
      Object.assign(s.uniforms, seasonU, grownU, photoU, meltU, { lifeLit: satUniforms.cfSatFilm, lifeSprays: { value: sprayTexture() } });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nuniform float lifeSway, lifeWindT;\nattribute float lifeNeedle, lifeBloom;\nattribute vec4 lifeSpray;\nvarying vec4 vSpray;\nvarying vec3 vTreeP;\nvarying float vTreeSeed, vTreeNeedle, vTreeBloom;\n#ifdef TREE_GROWN\nuniform vec3 grownEye;\nuniform float grownIn;\nvarying float vGone;\n${PHOTO}\n${MELT}\n#endif`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vTreeP = transformed;
          vSpray = lifeSpray;
          vTreeNeedle = lifeNeedle; // map/ground/dressing.ts: 1 on evergreen kinds
          vTreeBloom = lifeBloom; // and 1 on crabapples, 2 on chokecherries
          {${INSTANCE}
            #ifdef TREE_GROWN
              vGone = max(${GONE}, 1.0 - grownIn);
              vPhoto = lifePhoto((modelMatrix * lifeI[3]).xz);
              vMelt = lifeMelt((modelMatrix * lifeI[3]).xz);
            #endif
            ${SWAY}
          }`);
      fragDecl(s, "uniform float lifeLit, lifeTreeOn, lifeGold, lifeDrop, lifeSnowy, lifeFresh, lifeBlossom;", "varying vec3 vTreeP;\nvarying float vTreeSeed, vTreeNeedle, vTreeBloom;", TREE_GLSL, SPRAY_GLSL, `#ifdef TREE_GROWN\n${DITHER}\n${LEAF_GLSL}\nvarying float vGone;\nvarying vec3 vPhoto;\nvarying vec4 vMelt;\n#endif`);
      // High: a tree near the eye is a grown one (map/ground/grown/), and this crown fades in behind it
      s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n#ifdef TREE_GROWN\nif (vGone < 1.0 && lifeTileHash(floor(vec2(vTreeP.x + 2.0 * vTreeP.y, vTreeP.z - 1.4 * vTreeP.y) * 2.3)) >= vGone) discard;\n#endif");
      afterNormal(s, `
      #ifdef TREE_GROWN
        #define LEAVES 2.65 // High's hulls have leaves of their true size
      #else
        #define LEAVES 1.0
      #endif
      float leafShade = 1.0;
      bool hull = vSpray.z > 0.25 && vSpray.z < 0.75, off = false, twig = false; // off: no leaf here, twig: a bare twig if so
      float tone = 0.6; // the leaf's lightness here
      if (vSpray.z > 0.25) {
        // a hull near the crown's outside is what one sees of a far tree: its leaves in clumps big enough to show from there
        float outer = hull ? smoothstep(0.6, 1.0, vSpray.x) : 0.0;
        // leaves (map/ground/instancing/foliage.ts), a card's cut out: lit by the crown's shape on both sides, darker inside the crown
        vec3 cut = hull ? vec3(1.0, 0.8 * lifeHull(vTreeP * mix(LEAVES, 0.35, outer)), 0.0) : lifeCut(vSpray.xy, lifeTileHash(floor(vec2(vTreeP.x + vTreeP.y, vTreeP.z - 0.7 * vTreeP.y) * 22.0)) - 0.5);
        #ifdef TREE_DROP
          twig = cut.z > 0.5 && vTreeNeedle < 0.5;
        #endif
        #ifdef TREE_GROWN
          off = !hull && clamp(mix(2.2, 1.0, smoothstep(1.0, 3.0, lifeLod)) * (cut.x - 0.5) + 0.5, 0.0, 1.0) <= grownDither(); // leaves smaller than a pixel cover a part of it: cut at a half they are flat chunks. Larger ones have an edge, or the crown is a smudge
        #else
          off = cut.x < 0.5;
        #endif
        if (off && !twig) discard;
        tone = cut.y;
        normal = normalize(vNormal);
        // real leaves are duller than the models' flat greens, and no two trees the same
        // the chokecherry's purple is so dark that it took no light; crabapples and rowan berries stay green until the leaves turn
        if (lifeBase.r > lifeBase.g) diffuseColor.rgb = lifeIsFruit(lifeBase) > 0.5 ? mix(vec3(0.13, 0.19, 0.05), diffuseColor.rgb, min(1.0, 3.0 * lifeGold)) : diffuseColor.rgb * vec3(1.2, 1.35, 1.4) + 0.008;
        #ifdef TREE_GROWN
          diffuseColor.rgb = lifeTrueLeaf(diffuseColor.rgb, vTreeNeedle);
        #endif
        float g = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(vec3(g), diffuseColor.rgb, vTreeNeedle > 0.5 ? 0.65 : 0.78) * (vTreeNeedle > 0.5 ? 0.75 : 1.0) * mix(vec3(0.9, 0.95, 0.92), vec3(1.04, 1.04, 0.9), vTreeSeed);
        #ifdef TREE_GROWN
          if (lifeBase.g >= lifeBase.r) diffuseColor.rgb *= vTreeNeedle > 0.5 ? vPhoto.ggg : vPhoto; // needles do not dry out with the lawn: the photo's lightness only
        #endif
        leafShade = (hull ? vSpray.x * mix(1.0, 0.4 + 1.3 * tone, outer) : 1.0) * mix(0.8, 1.2, tone) * mix(0.6, 1.2, vSpray.w) * mix(0.6, 1.4, smoothstep(${noiseAt(0.01)}, ${noiseAt(0.99)}, lifeN(vTreeP.xz * 0.11 + vTreeP.y * vec2(0.07, 0.09) + vTreeSeed * 7.0).r)); // boughs in and out of the light
      }
      float fruit = lifeIsFruit(lifeBase);
      if (lifeTreeOn > 0.0 && max(lifeIsLeaf(lifeBase), fruit) > 0.5) {
        float needle = vTreeNeedle;
        // broadleaf through the fall: gold, then shedding leaf by leaf (fruit with the leaves) down to bare limbs
        // each tree keeps its own days: some still green while their neighbours are full gold; the late turners shed last
        float late = fract(vTreeSeed * 13.7);
        float drop = clamp(lifeDrop * 1.4 - 0.4 * late, 0.0, 1.0) * (1.0 - needle);
        float n = lifeN(vTreeP.xz * 0.12 + vTreeP.y * 0.05 + vTreeSeed * 7.0).r;
        float gold = clamp(lifeGold * 1.5 - 0.5 * late, 0.0, 1.0) * (1.0 - needle) * (1.0 - fruit);
        #ifdef TREE_DROP
          // n spread to an even 0..1 by its quantiles, so a crown half dropped has lost half its leaves
          float u = n < ${noiseAt(0.25)} ? 0.25 * smoothstep(${noiseAt(0.01)}, ${noiseAt(0.25)}, n) : n < ${noiseAt(0.5)} ? mix(0.25, 0.5, smoothstep(${noiseAt(0.25)}, ${noiseAt(0.5)}, n))
            : n < ${noiseAt(0.75)} ? mix(0.5, 0.75, smoothstep(${noiseAt(0.5)}, ${noiseAt(0.75)}, n)) : mix(0.75, 1.0, smoothstep(${noiseAt(0.75)}, ${noiseAt(0.99)}, n));
          off = off || drop >= 0.999 || u > mix(1.01, -0.01, hull ? min(1.0, 1.6 * drop) : drop);
          if (off && !twig) discard; // the inside goes first: sky shows through a thinning crown
        #endif
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        // Calgary's aspens, poplars and ash go lemon to amber gold (sRGB ~#e8c430 to #e3a630); about one in ten, the
        // maples and chokecherries, rusty red (#c8582c). Shaded by the leaf's own lightness, kept bright so it reads gold, not mustard
        vec3 fall = vTreeSeed > 0.9 ? vec3(0.58, 0.1, 0.025) : mix(vec3(0.8, 0.55, 0.03), vec3(0.75, 0.38, 0.03), vTreeSeed * vTreeSeed);
        fall *= clamp(lum * 3.5, 0.8, 1.2);
        // the last leaves on a tree go russet (linear #9c6232), not dead grey; fruit keeps its colour
        fall = mix(fall, vec3(0.33, 0.12, 0.03) * clamp(lum * 3.5, 0.8, 1.2), 0.5 * drop);
        #ifdef TREE_GROWN
          fall *= 0.75; // as bright as a turned aspen leaf measures (kinds.ts LEAF_GLSL)
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, fall, gold);
        leafShade *= 1.0 - 0.3 * gold * step(0.25, vSpray.z); // sprays catch more light than the facets the golds were picked on
        // spring: new leaves pale yellow-green (sRGB ~#b0cf50), darkening to summer green by mid-June
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.62, 0.08) * clamp(lum * 3.5, 0.85, 1.2), lifeFresh * 0.8 * (1.0 - needle) * (1.0 - fruit));
        // late May: crabapples rose pink (#eea0bc), chokecherries white racemes, in clusters over the crown; crabapple fruit sits where its flowers do
        if (lifeBlossom > 0.0 && vTreeBloom > 0.5) {
          float b = lifeN(vTreeP.xz * 0.9 + vTreeP.y * vec2(0.6, -0.7) + vTreeSeed * 5.0).r + 0.4 * (tone - 0.6);
          float T = mix(${noiseAt(0.99)}, ${noiseAt(0.35)}, lifeBlossom); // the top 65% of b at full bloom
          float f = max(fruit, smoothstep(T - 0.08, T + 0.08, b));
          vec3 petal = vTreeBloom < 1.5 ? vec3(0.85, 0.36, 0.49) : vec3(0.92, 0.91, 0.84);
          diffuseColor.rgb = mix(diffuseColor.rgb, petal * clamp(lum * 4.0, 0.9, 1.1), f * min(1.0, 2.0 * lifeBlossom));
        }
        // conifers hold snow on their upper sides
        float up = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, needle * lifeSnowy * mix(smoothstep(0.15, 0.5, up) * smoothstep(0.35, 0.6, n), 0.7 * smoothstep(0.5, 0.95, up) * smoothstep(0.54, 0.68, n + 0.3 * (tone - 0.5)), lifeLit)); // on High a spruce stays dark under its snow: the wind leaves it in clumps
      }
      if (lifeLit > 0.5 && lifeIsLeaf(lifeBase) > 0.5) diffuseColor.rgb *= vTreeNeedle > 0.5 ? vec3(1.2) : mix(vec3(1.15, 1.2, 0.9), vec3(1.0), lifeGold); // the light green leaves let through (life/light/grade.ts)
      if (off) diffuseColor.rgb = vec3(0.13, 0.105, 0.085), leafShade = mix(0.7, 1.1, vSpray.w);
      #ifdef TREE_GROWN
        // twigs from afar are a haze, as the grown trees' are (map/ground/grown/), not blots
        if (off && lifeTileHash(floor(vec2(vTreeP.x + 1.3 * vTreeP.y, vTreeP.z - 0.8 * vTreeP.y) * 9.0)) > 0.55) discard;
        if (off) diffuseColor.rgb *= 1.9;
      #endif
      // from afar a crown's boughs run together: at full strength they are black and lime specks
      #ifdef TREE_GROWN
        // and most of the leaves one sees from there lie in the shade of others, which the cards are too few to cast: darker and duller than lawn
        float away = smoothstep(300.0, 1500.0, distance(cameraPosition, vLifeW));
        leafShade = mix(leafShade, 0.95, 0.7 * away) * mix(1.0, 1.12, away);
        if (lifeIsLeaf(lifeBase) > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.25 * away * (1.0 - lifeGold));
        ${MELTED("lifeIsLeaf(lifeBase) * step(0.25, vSpray.z)")}
      #endif
      diffuseColor.rgb *= leafShade; // last, so the season's colours keep the depth
      #ifdef TREE_GROWN
        vec3 bareTwig = diffuseColor.rgb;
      #endif`);
      // light through the leaves, from behind them and strongest looking at the sun, as on the grown trees (map/ground/grown/leafLook.ts): High only, it took Medium 1 ms
      s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0 && defined( TREE_GROWN )
        if (lifeLit > 0.5 && vSpray.z > 0.25 && lifeIsLeaf(lifeBase) > 0.5) reflectedLight.directDiffuse += RECIPROCAL_PI * directLight.color * material.diffuseColor * vec3(1.0, 1.1, 0.6)
          * (vTreeNeedle > 0.5 ? 0.4 : 1.0) * (hull ? vSpray.x : 1.0) * (0.4 * clamp(0.4 - 0.6 * dot(normal, directLight.direction), 0.0, 1.0) + 0.45 * pow(saturate(-dot(geometryViewDir, directLight.direction)), 3.0));
      #endif`);
      // snow lies along a twig, it does not hide the card the twig is on (winter/snow.ts whitens what faces up)
      s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n#ifdef TREE_GROWN\nif (off) diffuseColor.rgb = mix(bareTwig, diffuseColor.rgb, 0.3);\nelse if (vTreeNeedle > 0.5) diffuseColor.rgb = mix(bareTwig, diffuseColor.rgb, 0.15); // its own snow lies on it already\n#endif");
    });
  });
}
