// Winter on every level but very low: snow on whatever faces up (roofs, the lit ground, crowns), whole in midwinter, in patches as it thins;
// roads and paths stay plowed but while it snows, plazas cleared in part, and open water freezes pale. One shader edit at start; no per-frame cost.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { sunAt, winter } from "../clock";
import { afterNormal, fragDecl, noiseAt, world } from "../glsl";
import { lookDate, onClock, onSurface, patch, snowCover, snowOnPaving } from "../hooks";
import { frozen, GROUND_GLSL } from "../nature/kinds";
import { SNOW_DEPTH_GLSL } from "./snowDepth";

/** Snow cover 0..1, 0 on very low or with no snow on the date shown; how frozen water is 0..1 (water.ts stills its ripples). */
export const snowU = { value: 0 }, frozenU = { value: 0 };
/** New snow on the roads and paths 0..1, while it snows. */
export const pavedSnowU = { value: 0 };
/** Horizontal unit vector toward the sun (world XZ) for wind-drift crest/trough shading; falls back to noon sun at night. */
const snowSunU = { value: new THREE.Vector2(-0.83, 0.55) };
/** 1 on High. */
const highU = { value: 0 };
/** Snow's colour, linear: a little blue in the white. */
export const SNOW = "vec3(0.86, 0.9, 0.97)";

export function snow(st: Stage) {
  const set = () => {
    const d = lookDate();
    highU.value = +st.graphics().lighting;
    snowU.value = snowCover(d);
    pavedSnowU.value = snowOnPaving();
    frozenU.value = frozen(winter(d)); // ice builds over the season: by the calendar, whatever today's weather
    const s = sunAt(d);
    if (s.y > 0.05) snowSunU.value.set(s.x, s.z).normalize();
    else snowSunU.value.set(-0.83, 0.55);
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  // edited now, not when snow first shows: afterNormal puts the latest edit first, so a late snow edit went under the lawns (grass.ts)
  onSurface(edit);
}

const edit = (m: THREE.Material) => patch(m, "snow", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeSnow: snowU, lifeSnowPaved: pavedSnowU, lifeFrozen: frozenU, lifeSnowSun: snowSunU, lifeSnowHigh: highU });
  fragDecl(s, "#define LIFE_SNOW", "uniform float lifeSnow, lifeSnowPaved, lifeSnowHigh;", "uniform float lifeFrozen;", GROUND_GLSL, SNOW_DEPTH_GLSL);
  // compute snow cover k BEFORE grass.ts so full-snow vector pixels skip grass's 4 noise fetches; apply SNOW after grass/trees before litter
  afterNormal(s, `float lifeSnowK = 0.0;
  vec3 lifeSnowWN = vec3(0.0, 1.0, 0.0);
  if (lifeSnow > 0.0) {
    float a = lifeSnow;
    lifeSnowWN = normalize(inverseTransformDirection(normal, viewMatrix));
    float up = lifeSnowWN.y;
    #ifdef GROUND
      float isW = lifeIsWater(lifeBase);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.8, 0.86), isW * lifeFrozen * (1.0 - lifeSnowHigh)); // on High water.ts has the ice
      float soft = lifeIsSoft(lifeBase);
      // paving: one even film (patches read as dirt), thin where plowed; new snow still lets the roads be told from the lawns
      lifeSnowK = smoothstep(0.65, 0.85, up) * a * (1.0 - soft) * (1.0 - isW) * mix(mix(0.1, 0.4, lifeIsPlaza(lifeBase)), 0.65, lifeSnowPaved);
      // on the ice it lies where the wind left it
      if (isW * lifeFrozen * lifeSnowHigh > 0.0) lifeSnowK = lifeFrozen * a * smoothstep(0.4, 0.52, 0.7 * lifeN(vLifeW.xz / 23.0).g + 0.3 * lifeN(vLifeW.zx / 5.1).r);
      a *= soft * (1.0 - isW);
    #endif
    if (a > 0.0 && up > 0.65) {
      vec2 p = vLifeW.xz;
      // thin cover drifts over a few hundred metres, the bare ground gathered in a few stretches; full cover has none
      a = clamp(a + 6.4 * a * (1.0 - a) * (lifeN(mat2(0.96, 0.28, -0.28, 0.96) * p / 310.0 + 0.71).r - 0.5), 0.0, 1.0);
      if (a >= 0.99) {
        // at full local cover c is 1.0 everywhere: skip the remaining 4 noise fetches
        lifeSnowK = smoothstep(0.65, 0.85, up);
      } else {
        vec2 w = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 67.0).rg - 0.5;
        // rotated incommensurate scales + domain warp so patches and feathered edges never form a repeating grid
        float b1 = lifeN(p / 29.0 + 1.1 * w).r;
        float b2 = lifeN(mat2(0.87, 0.5, -0.5, 0.87) * p / 47.0 + vec2(0.53, 0.19) - 0.7 * w).g;
        float big = 0.58 * b1 + 0.42 * b2;
        vec2 dw = vec2(b1, b2) - 0.5;
        float d1 = lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 11.3 + 1.6 * dw).r;
        float d2 = lifeN(mat2(0.76, 0.65, -0.65, 0.76) * p / 6.7 - 1.4 * dw + vec2(0.37, 0.81)).g;
        float n = 0.5 + (big - 0.5) / 0.72 + 0.16 * (d1 - 0.5) + 0.10 * (d2 - 0.5);
        // past the noise's ends, eased: full cover leaves no stray dots, a thaw still shows ground
        float q = mix(${noiseAt(0.99)} + 0.03, ${noiseAt(0.01)} - 0.15, a * a);
        float c = smoothstep(q - 0.04, q + 0.07, n);
        // wind-feathered snow wisps near patch margins (replaces the old 2.2 m repeating speckle tile)
        float edge = smoothstep(q - 0.18, q + 0.04, n + 0.18 * (d2 - 0.5));
        float d = edge * smoothstep(0.38, 0.66, 0.5 * (d1 + d2));
        lifeSnowK = smoothstep(0.65, 0.85, up) * max(c, 0.55 * d);
      }
    }
  }`);
  s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `float lifeSnowy1 = lifeSnowK;
  #ifdef GROUND
    if (lifeSnow > 0.0 && lifeIsSoft(lifeBase) > 0.5 && lifeSnowWN.y > 0.65) {
      float slopeSun, drift = lifeSnowDrift(vLifeW.xz, slopeSun);
      float upFade = smoothstep(0.65, 0.85, lifeSnowWN.y);
      #ifdef LIFE_SAT_HANDOFF
        float satK = cfSatK;
        float satDepth = satK > 0.0 ? lifeSnowDepth(lifeSnow, cfSatRaw, lifeSnowWN, drift) * upFade : 0.0;
        vec3 satSnow = satK > 0.0 ? lifeShadeSnow(diffuseColor.rgb, dot(cfSatRaw, vec3(0.2126, 0.7152, 0.0722)), satDepth, slopeSun) : diffuseColor.rgb;
      #else
        float satK = 0.0;
        float satDepth = 0.0;
        vec3 satSnow = diffuseColor.rgb;
      #endif
      vec3 vecSnow = satK < 0.999 ? mix(diffuseColor.rgb, lifeSnowTint(lifeSnowK, 0.14, slopeSun, 0.0), lifeSnowK) : satSnow;
      diffuseColor.rgb = satK >= 0.999 ? satSnow : satK <= 0.0 ? vecSnow : mix(vecSnow, satSnow, satK);
      float effDepth = satK >= 0.999 ? satDepth : satK <= 0.0 ? lifeSnowK : mix(lifeSnowK, satDepth, satK);
      lifeSnowy1 = effDepth;
      #ifdef LIT
        vec3 dN = vec3(-lifeSnowSun.x * slopeSun, 0.0, -lifeSnowSun.y * slopeSun);
        normal = normalize(normal + (viewMatrix * vec4(dN, 0.0)).xyz * 0.18 * smoothstep(0.25, 0.95, effDepth));
      #endif
    } else if (lifeSnowK > 0.0) {
      diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, lifeSnowK);
    }
  #else
    if (lifeSnowK > 0.0) {
      diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, lifeSnowK);
      #ifdef STANDARD
        metalnessFactor *= 1.0 - lifeSnowK;
        roughnessFactor = mix(roughnessFactor, 0.9, lifeSnowK);
      #endif
    }
  #endif
  if (lifeSnowHigh > 0.5 && lifeSnowy1 > 0.02) {
    // lit whole, snow is past the film curve's end and all of it one white: less light back, and lumps of a stride and of a boot
    // (each less what is broad in it, which would show the noise's repeat)
    vec2 p = vLifeW.xz, u = mat2(0.8, 0.6, -0.6, 0.8) * p / 13.7, v = mat2(0.28, -0.96, 0.96, 0.28) * p / 3.7;
    vec2 lump = lifeN(p / 47.0).rg - 0.5 + 1.2 * (lifeN(u).rg - textureLod(lifeNoise, u, 6.0).rg), boot = 1.2 * (lifeN(v).rg - textureLod(lifeNoise, v, 5.0).rg);
    float px = sqrt(length(dFdx(p)) * length(dFdy(p))), white = 0.7, crust = 0.0;
    vec2 hand = vec2(0.0);
    if (px < 0.08) { // near the eye: crumbs, and the crust the wind has cut, long along it and blue under its edge
      float close = smoothstep(0.08, 0.02, px), n = lifeN(mat2(0.92, -0.39, 0.39, 0.92) * p / vec2(9.0, 3.4)).r + 0.25 * boot.x;
      hand = (lifeTex(lifeNoise, p.yx / 0.83).rg - 0.5) * close;
      crust = close * smoothstep(0.5, 0.51, n) * smoothstep(0.58, 0.51, n) * smoothstep(0.0, 0.12, lump.y); // in some stretches
    }
    #ifdef GROUND
      if (lifeIsSoft(lifeBase) + lifeIsWater(lifeBase) < 0.5) white = 0.52, crust = 0.0; // trodden
    #endif
    normal = normalize(normal + mat3(viewMatrix) * vec3(lump.x + 0.7 * boot.x + hand.x, 0.0, lump.y + 0.7 * boot.y + hand.y) * 0.5 * lifeSnowy1);
    diffuseColor.rgb *= mix(vec3(1.0), white * (1.0 + 0.45 * lump.x + 0.3 * boot.y + 0.5 * hand.x + 0.14 * lifeSpeck(p, px)) * mix(vec3(1.0), vec3(0.72, 0.8, 0.9), crust), lifeSnowy1);
  }
  #include <emissivemap_fragment>`);
});
