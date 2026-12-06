// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy, drying through
// the fall with fallen leaves under the broadleaf crowns (leaves.ts), greening through the spring with dandelions in late May.
// Snow (snow.ts) lies over it. The roads and paths carry the winter's sanding gravel till the spring sweep.
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { bare, dandelions, greenUp, grit, winter } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { autumn, GROUND_GLSL } from "./kinds";
import { LEAVES_GLSL, leafBoxU, leafMapU } from "./leaves";

/** How much the grass shows 0..1 (0 on very low or with Seasons scenery off); how green it is 0..1 (straw in winter); fallen
 *  leaves on it 0..1. */
const grassU = { value: 0 }, greenU = { value: 1 }, litterU = { value: 0 };
/** Dandelions in flower 0..1; sanding gravel on the paving 0..1. */
const flowersU = { value: 0 }, gritU = { value: 0 };
/** How far the lawns dry out while the trees are bare: Calgary's go tan in fall and stay so till May; watered campus lawns hold some green. */
const DRY = 0.7;

export function grass(st: Stage) {
  const set = () => {
    grassU.value = LEVELS[st.level()].scenery ? 1 : 0;
    const d = lookDate();
    // spring greens on its own clock, ahead of the trees; the fall dries with them
    greenU.value = 1 - Math.max(winter(d), d.getMonth() < 6 ? 1 - greenUp(d) : DRY * bare(d));
    flowersU.value = dandelions(d);
    gritU.value = grit(d);
    litterU.value = d.getMonth() >= 6 ? autumn(bare(d)).drop : 0; // fall only: spring's lawns had the winter to rot them
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "grass", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeGrass: grassU, lifeGreen: greenU, lifeLitter: litterU, lifeFlowers: flowersU, lifeGrit: gritU, lifeLeafMap: leafMapU, lifeLeafBox: leafBoxU });
    fragDecl(s, "uniform float lifeGrass;", "uniform float lifeGreen;", "uniform float lifeLitter;", "uniform float lifeFlowers, lifeGrit;", "uniform sampler2D lifeLeafMap;\nuniform vec4 lifeLeafBox;", GROUND_GLSL, LEAVES_GLSL);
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
      if (lifeLitter > 0.0) {
        // fallen leaves: a carpet under each broadleaf crown (leaves.ts), a few blown between, thicker and thinner over a few m
        float under = texture2D(lifeLeafMap, (p - lifeLeafBox.xy) * lifeLeafBox.zw).r;
        float cover = lifeLitter * clamp((0.04 + under) * (0.7 + 0.6 * mid), 0.0, 0.97);
        c = mix(c, vec3(0.3, 0.17, 0.05), 0.5 * cover); // the older, flattened leaves between
        vec4 lf = lifeLeaves(p, cover);
        c = mix(c, lf.rgb, lf.a);
      }
      if (lifeFlowers > 0.0) {
        // dandelions (Calgary sprays few parks): yellow heads (#f2c81e) a hand apart, thick in some stretches, few in others
        // two small tiles at odd angles and sizes, so neither's repeat shows; heads ~0.1 m, a yellow haze from afar
        float h = 0.5 * (texture2D(lifeNoise, mat2(0.28, 0.96, -0.96, 0.28) * p / 2.1).r + texture2D(lifeNoise, mat2(0.8, -0.6, 0.6, 0.8) * p / 3.3 + 0.41).r);
        c = mix(c, vec3(0.88, 0.58, 0.01), lifeFlowers * smoothstep(0.585, 0.61, h + 0.2 * (big - 0.5) + 0.15 * (mid - 0.5)));
      }
      // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
      diffuseColor.rgb = mix(diffuseColor.rgb, c * (lifeBase.g / 0.69), lifeGrass);
    } else if (lifeGrass * lifeGrit > 0.0 && lifeIsWater(lifeBase) < 0.5) {
      // the winter's sanding gravel, dusty grey-buff (#a59a86), in patches the tyres and the wind left
      vec2 p = vLifeW.xz;
      float g = texture2D(lifeNoise, p / 9.7).r * 0.6 + texture2D(lifeNoise, mat2(0.6, 0.8, -0.8, 0.6) * p / 3.1).r * 0.4;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.3, 0.21), lifeGrit * 0.6 * smoothstep(0.42, 0.6, g));
    }
    #endif`);
  }));
}
