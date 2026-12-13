// Lawns on every level but very low: the soft map fills (grass, woods, pitches, the land) turn from flat legend pastel to grass,
// lush and dry patches over tens of metres, clumps over a few, blades underfoot; straw while the season is snowy, drying through
// the fall, greening through the spring with dandelions in late May. Snow (snow.ts) and fallen leaves (litter.ts) lie over it.
// The aerial (satellite.ts) is the colour from the air; its 0.4 m texels smear underfoot, so near the eye the lawn and the paving are drawn
// and the aerial only tints them. The roads and paths carry the winter's sanding gravel till the spring sweep.
import type { Stage } from "../../stage";
import { bare, dandelions, greenUp, grit, winter } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { lookDate, onClock, onSurface, patch } from "../hooks";
import { SAT_GLSL, satUniforms } from "../../map/ground/satellite";
import { GROUND_GLSL } from "./kinds";

/** How much the grass shows 0..1 (0 on very low or with Seasons scenery off); how green it is 0..1 (straw in winter). */
const grassU = { value: 0 };
export const greenU = { value: 1 };
/** Dandelions in flower 0..1; sanding gravel on the paving 0..1. */
const flowersU = { value: 0 }, gritU = { value: 0 };
/** How far the lawns dry out while the trees are bare: Calgary's go tan in fall and stay so till May; watered campus lawns hold some green. */
const DRY = 0.7;

/** lifeNear: 1 underfoot to 0 where an aerial texel is under a few pixels. lifeAsphalt: road and parking fills, the only bluish paving. */
const NEAR_GLSL = `
float lifeNear(vec3 w) { return 1.0 - smoothstep(35.0, 130.0, distance(cameraPosition, w)); }
float lifeAsphalt(vec3 c) { return step(0.02, c.b - c.r); }`;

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
    fragDecl(s, "#define LIFE_SAT_HANDOFF", "uniform float lifeGrass;", "uniform float lifeGreen;", "uniform float lifeFlowers, lifeGrit;", GROUND_GLSL, SAT_GLSL, NEAR_GLSL);
    afterNormal(s, `#ifdef GROUND
    vec3 cfSatRaw = vec3(0.0);
    float cfSatK = 0.0, near = lifeNear(vLifeW);
    #ifdef LIFE_SNOW
    if (lifeSnowK < 0.999 || cfSatOn > 0.5) {
    #endif
    if (lifeGrass > 0.0 && lifeIsSoft(lifeBase) > 0.5) {
      vec2 p = vLifeW.xz;
      vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
      float satK = cfSatOn > 0.5 ? cfSatCover(p, satUv) : 0.0;
      cfSatK = satK;
      float photoK = satK * (1.0 - 0.8 * near);
      #ifdef LIFE_SNOW
      bool snowFull = lifeSnowK >= 0.99;
      #else
      bool snowFull = false;
      #endif
      float fine = !snowFull && fwidth(p.x) < 0.25 ? lifeN(mat2(0.96, -0.28, 0.28, 0.96) * p / 0.9).r : 0.5;
      vec3 c = diffuseColor.rgb;
      if (photoK < 0.999 && !snowFull) {
        // a slow warp so the 256 px noise tile never shows its repeat
        vec2 w = lifeN(p / 79.0).rg - 0.5;
        float big = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 43.0 + 0.6 * w).r; // lush vs dry, ~20-40 m
        float mid = lifeN(p / 7.3 + w).g; // clumps, a few m
        // linear colours: lush #66793a, dry #918f59, winter straw #c2b98a
        c = mix(vec3(0.133, 0.191, 0.042), vec3(0.283, 0.274, 0.1), smoothstep(0.38, 0.72, big));
        // the dry patches go to straw first: all of it at lifeGreen 0, none at 1
        c = mix(c, vec3(0.54, 0.48, 0.25), pow(1.0 - lifeGreen, 1.3 - 0.6 * big)) * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
        if (lifeFlowers > 0.0) {
          // dandelions (Calgary sprays few parks): yellow heads (#f2c81e) a hand apart, thick in some stretches, few in others
          vec2 dh = lifeN(mat2(0.28, 0.96, -0.96, 0.28) * p / 2.6).rg;
          float h = 0.5 * (dh.x + dh.y);
          c = mix(c, vec3(0.88, 0.58, 0.01), lifeFlowers * smoothstep(0.585, 0.61, h + 0.2 * (big - 0.5) + 0.15 * (mid - 0.5)));
        }
        // blades underfoot: light tips over dark roots; gone before its 2 m tile shows as a pattern
        float grain = 1.0 - smoothstep(12.0, 50.0, distance(cameraPosition, vLifeW));
        if (grain > 0.0) c *= 1.0 + grain * 1.1 * (lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 1.7 + w).g + lifeN(p / 0.83 - w).r - 1.0);
        // keep the fill's own lightness ratio, so woods and pitches stay told apart from plain lawn
        c *= lifeBase.g / 0.69;
      }
      if (satK > 0.0) {
        cfSatRaw = cfSatSample(p, satUv);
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
        c = photoK >= 0.999 ? satC : mix(c, satC, photoK);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, c, lifeGrass);
    } else if (lifeGrass > 0.0 && lifeIsWater(lifeBase) < 0.5) {
      #ifdef LIFE_SNOW
      if (lifeSnowK < 0.999) {
      #endif
      vec2 p = vLifeW.xz;
      // the map's pale fills as asphalt and weathered concrete
      float asphalt = lifeAsphalt(lifeBase);
      vec3 paving = diffuseColor.rgb * mix(vec3(0.74, 0.72, 0.68), vec3(0.37, 0.36, 0.34), asphalt);
      if (near > 0.0) paving *= 1.0 + near * asphalt * 0.7 * (lifeN(p / 0.31).r + lifeN(p / 5.3).g - 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, paving, lifeGrass);
      if (cfSatOn > 0.5 && cfSatPaved > 0.0) {
        vec2 satUv = (p - cfSatBounds.xy) / cfSatBounds.zw;
        float satK = cfSatCover(p, satUv) * cfSatPaved * mix(0.1, 1.0, smoothstep(120.0, 500.0, distance(cameraPosition, vLifeW))); // a path is a few texels wide: smeared for longer
        if (satK > 0.0) {
          vec3 satC = cfSatSeason(cfSatSample(p, satUv), lifeGreen);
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
