// Winter on every level but very low: snow on whatever faces up (roofs, the lit ground, crowns), in patches that thin out with the season;
// roads and paths stay plowed, plazas cleared in part, and open water freezes pale. One shader edit at load, no per-frame cost.
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { sceneDate, winter } from "../clock";
import { afterNormal, fragDecl, noiseAt, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { frozen, GROUND_GLSL } from "../nature/kinds";

const deep = winter(sceneDate(location.search));
/** Snow cover 0..1, 0 on very low or with Seasons off; how frozen water is 0..1 (water.ts stills its ripples). */
export const snowU = { value: 0 }, frozenU = { value: frozen(deep) };
/** Snow's colour, linear: a little blue in the white. */
export const SNOW = "vec3(0.86, 0.9, 0.97)";

export function snow(st: Stage) {
  if (!deep) return;
  // the shaders are edited only if the real date has snow; the Seasons switch (lookDate) takes it away or gives it back
  const set = () => {
    const w = winter(lookDate());
    snowU.value = LEVELS[st.level()].scenery ? w : 0;
    frozenU.value = frozen(w);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "snow", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeSnow: snowU, lifeFrozen: frozenU });
    fragDecl(s, "uniform float lifeSnow;", "uniform float lifeFrozen;", GROUND_GLSL);
    afterNormal(s, `if (lifeSnow > 0.0) {
      float a = lifeSnow;
      #ifdef GROUND
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.8, 0.86), lifeIsWater(lifeBase) * lifeFrozen);
        a *= mix(mix(0.1, 0.55, lifeIsPlaza(lifeBase)), 1.0, lifeIsSoft(lifeBase)) * (1.0 - lifeIsWater(lifeBase)); // plowed: odd patches; plazas: half
      #endif
      vec2 p = vLifeW.xz;
      // cover drifts over a few hundred metres: some roofs near full, others wind-scoured
      a = clamp(a + 2.5 * (texture2D(lifeNoise, mat2(0.96, 0.28, -0.28, 0.96) * p / 310.0 + 0.71).r - 0.5), 0.0, 1.0);
      // two slow reads, turned off the grid, bend the 23 m tile so no two patches share a shape and the repeat never lines up
      vec2 w = vec2(texture2D(lifeNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 67.0).r,
                    texture2D(lifeNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 89.0 + 0.37).r) - 0.5;
      // patches covering about share a, edges ragged at ~5 m and ~1.5 m
      float n = texture2D(lifeNoise, p / 23.0 + 2.0 * w).r
        + 0.15 * (texture2D(lifeNoise, mat2(0.28, -0.96, 0.96, 0.28) * p / 5.3 + w).r - 0.5)
        + 0.07 * (texture2D(lifeNoise, p / 1.6).r - 0.5);
      float q = mix(${noiseAt(0.99)}, ${noiseAt(0.01)}, a);
      float k = smoothstep(0.65, 0.85, inverseTransformDirection(normal, viewMatrix).y) * smoothstep(q, q + 0.03, n);
      diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, k);
      #ifdef STANDARD
        metalnessFactor *= 1.0 - k;
        roughnessFactor = mix(roughnessFactor, 0.9, k);
      #endif
    }`);
  }));
}
