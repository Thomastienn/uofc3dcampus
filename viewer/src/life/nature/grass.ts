// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy, drying through
// the fall, greening through the spring with dandelions in late May. Snow (snow.ts) and fallen leaves (litter.ts) lie over it.
// The roads and paths carry the winter's sanding gravel till the spring sweep.
import type { Stage } from "../../stage";
import { bare, dandelions, greenUp, grit, winter } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { SAT_GLSL, satUniforms } from "../../map/ground/satellite";
import { GROUND_GLSL } from "./kinds";

/** How much the grass shows 0..1 (0 on very low or with Seasons scenery off); how green it is 0..1 (straw in winter). */
const grassU = { value: 0 }, greenU = { value: 1 };
/** Dandelions in flower 0..1; sanding gravel on the paving 0..1. */
const flowersU = { value: 0 }, gritU = { value: 0 };
/** How far the lawns dry out while the trees are bare: Calgary's go tan in fall and stay so till May; watered campus lawns hold some green. */
const DRY = 0.7;

/** At eye height (Explore) one aerial pixel covers a stride and smears: nearby, only its colour over ~13 m tints the drawn ground. */
const NEAR_SAT = `#ifdef GROUND
float cfSatFar(vec3 p) { return cfCloseGround ? smoothstep(25.0, 90.0, distance(cameraPosition, p)) : 1.0; }
vec3 cfSatAt(vec2 p, vec2 satUv, float far) {
  if (far >= 1.0) return cfSatSample(p, satUv);
  vec2 coreUv = (p - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
  vec3 tone = mix(textureLod(cfSatMap, satUv, 3.0).rgb, textureLod(cfSatCore, coreUv, 5.0).rgb, cfSatCoreOn * cfSatEdge(coreUv));
  return far > 0.0 ? mix(tone, cfSatSample(p, satUv), far) : tone;
}
#endif`;

export function grass(st: Stage) {
  const set = () => {
    grassU.value = st.graphics().scenery ? 1 : 0;
    const d = lookDate();
    // spring greens on its own clock, ahead of the trees; the fall dries with them
    greenU.value = 1 - Math.max(winter(d), d.getMonth() < 6 ? 1 - greenUp(d) : DRY * bare(d));
    flowersU.value = dandelions(d);
    gritU.value = grit(d);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface((m) => patch(m, "grass", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeGrass: grassU, lifeGreen: greenU, lifeFlowers: flowersU, lifeGrit: gritU, ...satUniforms });
    fragDecl(s, "#define LIFE_SAT_HANDOFF", "uniform float lifeGrass;", "uniform float lifeGreen;", "uniform float lifeFlowers, lifeGrit;", GROUND_GLSL, NEAR_SAT, SAT_GLSL);
    afterNormal(s, `#ifdef GROUND
    vec3 cfSatRaw = vec3(0.0);
    float cfSatK = 0.0;
    #ifdef LIFE_SNOW
    if (lifeSnowK < 0.999 || cfSatOn > 0.5) {
    #endif
    if (lifeGrass > 0.0 && lifeIsSoft(lifeBase) > 0.5) {
      vec2 p = vLifeW.xz;
      vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
      float satFar = cfSatFar(vLifeW);
      float satK = cfSatOn > 0.5 ? cfSatEdge(satUv) * mix(0.6, 1.0, satFar) : 0.0;
      cfSatK = satK;
      #ifdef LIFE_SNOW
      bool snowFull = lifeSnowK >= 0.99;
      #else
      bool snowFull = false;
      #endif
      float fine = !snowFull && fwidth(p.x) < 0.25 ? lifeN(mat2(0.96, -0.28, 0.28, 0.96) * p / 0.9).r : 0.5;
      vec3 c = diffuseColor.rgb;
      if (satK < 0.999 && !snowFull) {
        // a slow warp so the 256 px noise tile never shows its repeat
        vec2 w = lifeN(p / 79.0).rg - 0.5;
        float big = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 43.0 + 0.6 * w).r; // lush vs dry, ~20-40 m
        float mid = lifeN(p / 7.3 + w).g; // clumps, a few m
        // linear colours: lush #8fbb6a, dry #bfc283, winter straw #c2b98a
        c = mix(vec3(0.27, 0.5, 0.14), vec3(0.52, 0.54, 0.23), smoothstep(0.38, 0.72, big));
        // the dry patches go to straw first: all of it at lifeGreen 0, none at 1
        c = mix(c, vec3(0.54, 0.48, 0.25), pow(1.0 - lifeGreen, 1.3 - 0.6 * big)) * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
        if (lifeFlowers > 0.0) {
          // dandelions (Calgary sprays few parks): yellow heads (#f2c81e) a hand apart, thick in some stretches, few in others
          vec2 dh = lifeN(mat2(0.28, 0.96, -0.96, 0.28) * p / 2.6).rg;
          float h = 0.5 * (dh.x + dh.y);
          c = mix(c, vec3(0.88, 0.58, 0.01), lifeFlowers * smoothstep(0.585, 0.61, h + 0.2 * (big - 0.5) + 0.15 * (mid - 0.5)));
        }
        // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
        c *= lifeBase.g / 0.69;
      }
      if (satK > 0.0) {
        cfSatRaw = cfSatAt(p, satUv, satFar);
        vec3 satC = cfSatSeason(cfSatRaw, lifeGreen);
        #ifdef USE_COLOR
          if (!snowFull) {
            satC *= 0.93 + 0.14 * fine;
            if (lifeFlowers > 0.0) {
              vec2 dh = lifeN(mat2(0.28, 0.96, -0.96, 0.28) * p / 2.6).rg;
              satC = mix(satC, vec3(0.88, 0.58, 0.01), lifeFlowers * smoothstep(0.59, 0.615, 0.5 * (dh.x + dh.y)));
            }
          }
        #endif
        c = satK >= 0.999 ? satC : mix(c, satC, satK);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, c, lifeGrass);
    } else if (lifeGrass > 0.0 && lifeIsWater(lifeBase) < 0.5) {
      #ifdef LIFE_SNOW
      if (lifeSnowK < 0.999) {
      #endif
      vec2 p = vLifeW.xz;
      if (cfSatOn > 0.5 && cfSatPaved > 0.0) {
        vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
        float satK = cfSatEdge(satUv) * cfSatPaved;
        if (satK > 0.0) {
          vec3 satC = cfSatSeason(cfSatAt(p, satUv, cfSatFar(vLifeW)), lifeGreen);
          diffuseColor.rgb = mix(diffuseColor.rgb, satC, satK * lifeGrass);
        }
      }
      if (lifeGrit > 0.0) {
        // the winter's sanding gravel, dusty grey-buff (#a59a86), in patches the tyres and the wind left
        // warped, rotated incommensurate scales so the patches never line up into a visible repeat
        vec2 gw = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 61.0 + 0.17).rg - 0.5;
        float g1 = lifeN(mat2(0.94, 0.34, -0.34, 0.94) * p / 17.3 + 1.2 * gw).r;
        float g2 = lifeN(mat2(0.42, -0.91, 0.91, 0.42) * p / 7.1 - 1.5 * gw + 0.8 * vec2(g1 - 0.5, 0.5 - g1)).g;
        float g = 0.6 * g1 + 0.4 * g2;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.3, 0.21), lifeGrit * 0.5 * smoothstep(0.44, 0.64, g));
      }
      #ifdef LIFE_SNOW
      }
      #endif
    }
    #ifdef LIFE_SNOW
    }
    #endif
    #endif`);
  }));
}
