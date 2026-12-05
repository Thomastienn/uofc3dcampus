// Trees on every level but very low: broadleaf crowns turn gold through the fall (Calgary's aspens and ash) and drop to a sparse twiggy crown, conifers
// hold snow in winter, and every tree leans in a gusty wind. Leaves and trunk share one mesh and material, told apart by colour (kinds.ts);
// evergreens by a per-vertex flag dressing.ts sets.
import * as THREE from "three";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { bare, sceneDate, winter } from "../clock";
import { afterNormal, fragDecl, INSTANCE, noiseAt, world } from "../glsl";
import { lookDate, onClock, onDressed, patch } from "../hooks";
import { autumn, TREE_GLSL } from "./kinds";
import { SNOW } from "../winter/snow";

const date = sceneDate(location.search);
const { gold, drop } = autumn(bare(date)), snowy = winter(date);
/** Season edits on (1, not very low, Seasons switch on and a season to show) or off; sway on (1 once animated) or off; wind time, s. */
const onU = { value: 0 }, swayU = { value: 0 }, timeU = { value: 0 };
const PREFIX = "/models/_trees/";

export function trees(st: Stage) {
  const set = () => {
    const d = lookDate(); // the shader's season is the real date's (below); the Seasons switch only turns it off
    onU.value = LEVELS[st.level()].scenery && (bare(d) > 0 || winter(d) > 0) ? 1 : 0;
    swayU.value = 0;
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  st.animate((t) => void ((timeU.value = t), (swayU.value = 1)));
  const done = new WeakSet<THREE.Material>();
  onDressed((url, ims) => {
    const m = ims[0]?.material;
    // on very low the material is left as it was (no discard in the shader); dressing.ts makes a new one when the level changes
    if (!url.startsWith(PREFIX) || !(m instanceof THREE.Material) || done.has(m) || !LEVELS[st.level()].scenery) return;
    done.add(m);
    patch(m, "trees", (s) => {
      world(s);
      Object.assign(s.uniforms, { lifeTreeOn: onU, lifeSway: swayU, lifeWindT: timeU });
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
      if (!gold && !snowy) return;
      fragDecl(s, "uniform float lifeTreeOn;", "varying vec3 vTreeP;\nvarying float vTreeSeed, vTreeNeedle;", TREE_GLSL);
      afterNormal(s, `if (lifeTreeOn > 0.0 && lifeIsLeaf(lifeBase) > 0.5) {
        float needle = vTreeNeedle;
        float n = texture2D(lifeNoise, vTreeP.xz * 0.12 + vTreeP.y * 0.05 + vTreeSeed * 7.0).r;
        // broadleaf through the fall: gold, then fallen but for a sparse crown that reads as twigs
        float gold = ${gold.toFixed(3)} * (1.0 - needle), drop = ${drop.toFixed(3)} * (1.0 - needle);
        if (n > mix(1.01, ${noiseAt(0.12)}, drop)) discard; // keeps ~12% when bare
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        vec3 fall = mix(vec3(0.62, 0.4, 0.04), vec3(0.6, 0.2, 0.03), vTreeSeed * vTreeSeed) * clamp(lum * 2.5, 0.5, 1.3);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, fall, gold), vec3(0.09, 0.075, 0.06), drop);
        // conifers hold snow on their upper sides
        float up = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, needle * ${snowy.toFixed(3)} * smoothstep(0.15, 0.5, up) * smoothstep(0.35, 0.6, n));
      }`);
    });
  });
}
