// Ponds and the river on high: wind ripples that catch the sun, deeper (darker) where you look straight down. Water is not a mesh
// of its own but MAP_KINDS.water's colour in the lit ground fills (look.ts), so the shader picks it out by colour. Still when frozen.
import type { Stage } from "../../stage";
import { afterNormal, fragDecl, world } from "../glsl";
import { onSurface, patch } from "../hooks";
import { GROUND_GLSL } from "./kinds";
import { frozenU } from "../winter/snow";

/** Seconds, advanced while the scene moves. */
const timeU = { value: 0 };

export function water(st: Stage) {
  st.animate((t) => void (timeU.value = t));
  onSurface((m) => patch(m, "water", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeFrozen: frozenU, lifeWaterT: timeU });
    fragDecl(s, "uniform float lifeFrozen;", "uniform float lifeWaterT;", GROUND_GLSL);
    afterNormal(s, `float lifeWet = 0.0;
      #ifdef LIT
        lifeWet = lifeIsWater(lifeBase) * (1.0 - lifeFrozen);
        if (lifeWet > 0.0) {
          vec2 p = vLifeW.xz;
          float t = lifeWaterT, px = length(fwidth(p)); // m per pixel: ripples finer than a few pixels would shimmer, so they fade
          // three ripple trains (~8, 3.5 and 2 m) across the wind; the slope of their sum tilts the normal
          vec2 g = vec2(0.92, 0.39) * cos(dot(p, vec2(0.92, 0.39)) * 0.8 - t * 1.1) * (1.0 - smoothstep(1.0, 3.0, px))
            + (vec2(0.6, -0.8) * cos(dot(p, vec2(0.6, -0.8)) * 1.8 - t * 1.7) * 0.6
            + vec2(-0.2, 0.98) * cos(dot(p, vec2(-0.2, 0.98)) * 3.1 - t * 2.3) * 0.4) * (1.0 - smoothstep(0.3, 0.9, px));
          g *= 0.4 + texture2D(lifeNoise, p / 60.0 + t * 0.003).r; // calmer and choppier stretches
          normal = normalize(mix(normal, (viewMatrix * vec4(normalize(vec3(-0.15 * g.x, 1.0, -0.15 * g.y)), 0.0)).xyz, lifeWet));
          diffuseColor.rgb *= mix(1.0, 0.72 + 0.28 * (1.0 - abs(dot(normal, normalize(vViewPosition)))), lifeWet);
        }
      #endif`);
    // shortcut: the glint ignores building and cloud shadows; pass it through RE_Direct if a shaded glint shows
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `#if defined( LIT ) && NUM_DIR_LIGHTS > 0
        if (lifeWet > 0.0) {
          vec3 h = normalize(directionalLights[0].direction + normalize(vViewPosition));
          outgoingLight += lifeWet * 0.5 * directionalLights[0].color * pow(max(dot(normal, h), 0.0), 150.0);
        }
      #endif
      #include <opaque_fragment>`);
  }));
}
