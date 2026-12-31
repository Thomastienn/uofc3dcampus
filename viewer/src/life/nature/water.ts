// Pools, ponds and the river on high: dark, with wind ripples that catch the sun and mirror the sky (the panes' cube). Water is not a mesh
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
        // grey ice, paler where snow blew over it
        if (lifeFrozen > 0.0 && lifeIsWater(lifeBase) > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.385, 0.39) * (0.2 + 1.6 * lifeN(vLifeW.xz / 17.0).r), lifeFrozen);
        if (lifeWet > 0.0) {
          vec2 p = vLifeW.xz;
          float t = lifeWaterT, px = length(fwidth(p)); // m per pixel: ripples finer than a few pixels would shimmer, so they fade
          // ripples of two sizes drift over each other down the wind, turned so that neither shows its repeat
          vec2 wind = vec2(0.92, 0.39) * t, q = mat2(0.8, 0.6, -0.6, 0.8) * p;
          vec2 g = (lifeN((p - 0.22 * wind) / 6.1).rg - 0.5) * (1.0 - smoothstep(0.3, 1.0, px)) + 0.9 * (lifeN((q + 0.13 * wind) / 2.3).gr - 0.5) * (1.0 - smoothstep(0.12, 0.4, px));
          // and small ones near the eye, long across the wind: with the big ones alone the sky lay on it in swirls, like oil
          vec2 c = mat2(0.92, -0.39, 0.39, 0.92) * p - vec2(0.3 * t, 0.0);
          g = 0.7 * g + (1.3 * (lifeTex(lifeNoise, c / vec2(1.1, 2.9)).rg - 0.5) + 1.1 * (lifeTex(lifeNoise, (c.yx + 0.2 * t) / vec2(1.3, 0.47)).rg - 0.5)) * (1.0 - smoothstep(0.03, 0.12, px));
          g *= 0.06 + 0.26 * smoothstep(0.35, 0.65, lifeN((p - 0.5 * wind) / 60.0).r); // calmer and choppier stretches
          vec3 up = normalize(vec3(-g.x, 1.0, -g.y)), ray = normalize(vLifeW - cameraPosition), r = reflect(ray, up);
          normal = normalize(mix(normal, mat3(viewMatrix) * up, lifeWet));
          // what is under it is dark; on it the sky, more of it the flatter one looks, and the trees and walls round it before the lowest of that
          float back = 0.02 + 0.98 * pow(1.0 - max(dot(-ray, up), 0.0), 5.0);
          vec3 sky = textureLod(cfSkyCube, vec3(r.x, abs(r.y), r.z), 1.5).rgb;
          sky *= 0.9 + 1.4 * sky * sky; // the screen's colours as light (light/windows/mirror.ts cfSkyAt)
          float line = 0.1 + 0.2 * lifeN(vec2(atan(r.x, r.z) * 0.6, 0.3)).g;
          sky = mix(vec3(0.075, 0.085, 0.06) * cfPaneSky, sky, smoothstep(line - 0.09, line + 0.12, abs(r.y)));
          vec4 seen = cfScreenSeen(vLifeW, normalize(vec3(r.x, abs(r.y), r.z)), 0.1);
          sky = mix(sky, seen.rgb, seen.a);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.07, 0.06) * (1.0 - back), lifeWet);
          totalEmissiveRadiance += lifeWet * back * sky;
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
