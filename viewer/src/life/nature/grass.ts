// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy, drying through
// the fall with fallen leaves in drifts. Snow (snow.ts) lies over it.
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { bare, winter } from "../clock";
import { afterNormal, fragDecl, noiseAt, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { autumn, GROUND_GLSL } from "./kinds";

/** How much the grass shows 0..1 (0 on very low or with Seasons scenery off); how green it is 0..1 (straw in winter); fallen
 *  leaves on it 0..1. */
const grassU = { value: 0 }, greenU = { value: 1 }, litterU = { value: 0 };
/** How far the lawns dry out while the trees are bare: Calgary's go tan in fall and stay so till May; watered campus lawns hold some green. */
const DRY = 0.7;

export function grass(st: Stage) {
  const set = () => {
    grassU.value = LEVELS[st.level()].scenery ? 1 : 0;
    const d = lookDate();
    greenU.value = 1 - Math.max(winter(d), DRY * bare(d));
    litterU.value = d.getMonth() >= 6 ? autumn(bare(d)).drop : 0; // fall only: spring's lawns had the winter to rot them
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "grass", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeGrass: grassU, lifeGreen: greenU, lifeLitter: litterU });
    fragDecl(s, "uniform float lifeGrass;", "uniform float lifeGreen;", "uniform float lifeLitter;", GROUND_GLSL);
    afterNormal(s, `#ifdef GROUND
    if (lifeGrass > 0.0 && lifeIsSoft(lifeBase) > 0.5) {
      vec2 p = vLifeW.xz;
      // a slow warp so the 128 px noise tile never shows its repeat
      vec2 w = vec2(texture2D(lifeNoise, p / 71.0).r, texture2D(lifeNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 97.0 + 0.37).r) - 0.5;
      float big = texture2D(lifeNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 43.0 + 0.6 * w).r; // lush vs dry, ~20-40 m
      float mid = texture2D(lifeNoise, p / 7.3 + w).r; // clumps, a few m
      float fine = texture2D(lifeNoise, mat2(0.96, -0.28, 0.28, 0.96) * p / 0.9).r; // blades, mipmapped away from afar
      // linear colours: lush #8fbb6a, dry #bfc283, winter straw #c2b98a
      vec3 c = mix(vec3(0.27, 0.5, 0.14), vec3(0.52, 0.54, 0.23), smoothstep(0.38, 0.72, big));
      // the dry patches go to straw first: all of it at lifeGreen 0, none at 1
      c = mix(c, vec3(0.54, 0.48, 0.25), pow(1.0 - lifeGreen, 1.3 - 0.6 * big)) * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
      // fallen leaves: drifts over ~10 m, in clumps a hand or two across, gold to brown (linear #e3b23c, #8c5a2a)
      float drift = texture2D(lifeNoise, mat2(0.28, 0.96, -0.96, 0.28) * p / 11.0 + 0.6 * w + 0.21).r;
      float blob = texture2D(lifeNoise, mat2(0.8, -0.6, 0.6, 0.8) * p / 0.7 + w).r;
      // a twentieth of the lawn under leaves between drifts, a third in one
      float q = mix(${noiseAt(0.95)}, ${noiseAt(0.65)}, smoothstep(${noiseAt(0.4)}, ${noiseAt(0.85)}, drift));
      float leaf = lifeLitter * smoothstep(q - 0.02, q + 0.03, blob);
      c = mix(c, mix(vec3(0.76, 0.45, 0.05), vec3(0.26, 0.1, 0.02), fine), leaf * 0.7);
      // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
      diffuseColor.rgb = mix(diffuseColor.rgb, c * (lifeBase.g / 0.69), lifeGrass);
    }
    #endif`);
  }));
}
