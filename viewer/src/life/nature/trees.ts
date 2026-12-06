// Trees on every level but very low: broadleaf crowns turn gold through the fall (Calgary's aspens and ash) and drop to a sparse twiggy crown, conifers
// hold snow in winter, and every tree leans in a gusty wind. Leaves and trunk share one mesh and material, told apart by colour (kinds.ts);
// evergreens by a per-vertex flag dressing.ts sets.
import * as THREE from "three";
import { NO_AO } from "../../post";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { bare, winter } from "../clock";
import { afterNormal, fragDecl, INSTANCE, world } from "../glsl";
import { lookDate, onClock, onDressed, patch } from "../hooks";
import { autumn, TREE_GLSL } from "./kinds";
import { SNOW } from "../winter/snow";

/** Season edits on (1, not very low and a season to show) or off; sway on (1 once animated) or off; wind time, s. */
const onU = { value: 0 }, swayU = { value: 0 }, timeU = { value: 0 };
/** The season shown (lookDate): broadleaf gold and fallen shares (kinds.ts autumn), conifer snow (clock.ts winter). */
const goldU = { value: 0 }, dropU = { value: 0 }, snowyU = { value: 0 };
const PREFIX = "/models/_trees/";
let forest: THREE.Object3D | undefined;

export function trees(st: Stage) {
  const set = () => {
    const d = lookDate();
    onU.value = LEVELS[st.level()].scenery && (bare(d) > 0 || winter(d) > 0) ? 1 : 0;
    ({ gold: goldU.value, drop: dropU.value } = autumn(bare(d)));
    snowyU.value = winter(d);
    // mostly bare: no AO or shadow, whose passes would draw the fallen crowns (the bare limbs lose theirs too)
    forest?.layers.set(onU.value && dropU.value > 0.5 ? NO_AO : 0);
    st.renderer.shadowMap.needsUpdate = true;
    swayU.value = 0;
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  st.animate((t) => void ((timeU.value = t), (swayU.value = 1)));
  const done = new WeakSet<THREE.Material>();
  onDressed((url, ims) => {
    if (url === PREFIX + "batch.glb") (forest = ims[0]), set();
    const m = ims[0]?.material;
    // on very low the material is left as it was (no discard in the shader); dressing.ts makes a new one when the level changes
    if (!url.startsWith(PREFIX) || !(m instanceof THREE.Material) || done.has(m) || !LEVELS[st.level()].scenery) return;
    done.add(m);
    patch(m, "trees", (s) => {
      world(s);
      Object.assign(s.uniforms, { lifeTreeOn: onU, lifeSway: swayU, lifeWindT: timeU, lifeGold: goldU, lifeDrop: dropU, lifeSnowy: snowyU });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float lifeSway, lifeWindT;\nattribute float lifeNeedle;\nvarying vec3 vTreeP;\nvarying float vTreeSeed, vTreeNeedle;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vTreeP = transformed;
          vTreeNeedle = lifeNeedle; // map/ground/dressing.ts: 1 on evergreen kinds
          {${INSTANCE}
            vec3 base = ( modelMatrix * lifeI[ 3 ] ).xyz;
            vTreeSeed = fract( sin( dot( base.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
            float k = dot( lifeI[ 0 ].xyz, lifeI[ 0 ].xyz ); // scale squared
            float h = max( transformed.y, 0.0 ) * sqrt( k ); // m above the trunk base
            float t = lifeWindT;
            // slow gusts roll across the campus; each tree rocks at its own phase; the lean grows with height squared (~0.3 m at 15 m)
            float gust = 0.55 + 0.45 * sin( t * 0.23 + base.x * 0.003 ) * sin( t * 0.37 - base.z * 0.004 );
            float rock = 0.6 + 0.4 * sin( t * 1.6 + vTreeSeed * 6.28 );
            vec3 o = vec3( 0.92, 0.0, 0.39 ) * ( lifeSway * gust * rock * 0.0012 * h * h ); // world, downwind of a westerly
            transformed += transpose( mat3( lifeI ) ) * o / k; // into the copy's frame (rotation and uniform scale)
          }`);
      fragDecl(s, "uniform float lifeTreeOn, lifeGold, lifeDrop, lifeSnowy;", "varying vec3 vTreeP;\nvarying float vTreeSeed, vTreeNeedle;", TREE_GLSL);
      afterNormal(s, `float fruit = lifeIsFruit(lifeBase);
      if (lifeTreeOn > 0.0 && max(lifeIsLeaf(lifeBase), fruit) > 0.5) {
        float needle = vTreeNeedle;
        float n = texture2D(lifeNoise, vTreeP.xz * 0.12 + vTreeP.y * 0.05 + vTreeSeed * 7.0).r;
        // broadleaf through the fall: gold, then fallen (fruit with the leaves) down to bare limbs
        // each tree turns on its own day: some still green while their neighbours are full gold
        float gold = clamp(lifeGold * 1.5 - 0.5 * fract(vTreeSeed * 13.7), 0.0, 1.0) * (1.0 - needle) * (1.0 - fruit), drop = lifeDrop * (1.0 - needle);
        if (n > mix(1.01, -0.01, drop)) discard;
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        // Calgary's aspens, poplars and ash go lemon to amber gold (sRGB ~#e8c430 to #e3a630); about one in ten, the
        // maples and chokecherries, rusty red (#c8582c). Shaded by the leaf's own lightness, kept bright so it reads gold, not mustard
        vec3 fall = vTreeSeed > 0.9 ? vec3(0.58, 0.1, 0.025) : mix(vec3(0.8, 0.55, 0.03), vec3(0.75, 0.38, 0.03), vTreeSeed * vTreeSeed);
        fall *= clamp(lum * 3.5, 0.8, 1.2);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, fall, gold), vec3(0.09, 0.075, 0.06), drop * (1.0 - fruit)); // fruit keeps its colour
        // conifers hold snow on their upper sides
        float up = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, needle * lifeSnowy * smoothstep(0.15, 0.5, up) * smoothstep(0.35, 0.6, n));
      }`);
    });
  });
}
