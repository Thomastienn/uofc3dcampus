// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy. Snow (snow.ts) lies over it.
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { winter } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { GROUND_GLSL } from "./kinds";

/** How much the grass shows 0..1 (0 on very low or with Seasons scenery off); how green it is 0..1 (straw in winter). */
const grassU = { value: 0 }, greenU = { value: 1 };

export function grass(st: Stage) {
  const set = () => {
    grassU.value = LEVELS[st.level()].scenery ? 1 : 0;
    greenU.value = 1 - winter(lookDate());
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "grass", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeGrass: grassU, lifeGreen: greenU });
    fragDecl(s, "uniform float lifeGrass;", "uniform float lifeGreen;", GROUND_GLSL);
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
      c = mix(vec3(0.54, 0.48, 0.25), c, lifeGreen) * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
      // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
      diffuseColor.rgb = mix(diffuseColor.rgb, c * (lifeBase.g / 0.69), lifeGrass);
    }
    #endif`);
  }));
}
