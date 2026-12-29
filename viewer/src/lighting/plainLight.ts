// The light with Sky and seasons off: a fixed noon, or with the Dark theme a dim blue dusk. Sky and seasons on, life/light/daylight.ts sets the light over it.
import * as THREE from "three";
import type { Graphics } from "../quality";
import { groundTint } from "./look";

/** The daytime fog and horizon. */
export const HAZE = 0xeef1f4;
const ZENITH = 0xb9d3ec;
/** warm sun, cool sky fill: lit faces read warm and shaded faces cool, like daylight. env: scene.environmentIntensity, low as the
 *  hemisphere light already gives the ambient; this mostly adds reflections. tint: the unlit ground's light. */
const NOON = { sun: 0xfff1dc, sky: 0xe3eefa, ground: 0x8f8a80, haze: HAZE, top: ZENITH, env: 0.4, sunI: 1, hemiI: 1, tint: [1, 1, 1] };
const DUSK: typeof NOON = { sun: 0x9fb6e6, sky: 0x7f8fb8, ground: 0x3a3f4e, haze: 0x1b2230, top: 0x0d121d, env: 0.05, sunI: 0.3, hemiI: 0.4, tint: [0.1, 0.12, 0.17] };

/** Sky gradient: the zenith's colour fading to the haze at the horizon; the fog has the haze's colour too. */
function gradient({ top, haze }: typeof NOON) {
  const sky = document.createElement("canvas"), css = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
  sky.width = 2;
  sky.height = 256;
  const ctx = sky.getContext("2d")!, grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, css(top));
  grad.addColorStop(1, css(haze));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(sky);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function plainLight(scene: THREE.Scene, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, fog: THREE.Fog) {
  const day = gradient(NOON);
  let night: THREE.Texture | undefined;
  return {
    day,
    /** Set the light for g. Rich lighting (high) lights the ground (look.ts) in place of the shadow catcher, with a stronger sun against a
     *  dimmer sky: sunlit ground about as bright as the flat colour, shade and shadows deeper. Without it the flat map look stays. */
    set(g: Graphics, dark: boolean) {
      const l = dark ? DUSK : NOON;
      sun.color.set(l.sun);
      sun.intensity = (g.lighting ? 3.3 : 1.6) * l.sunI;
      hemi.color.set(l.sky);
      hemi.groundColor.set(l.ground);
      hemi.intensity = (g.lighting ? 1.1 : 2.2) * l.hemiI;
      // The sky gradient also lights everything, as scene.environment (stage.ts bakeLight). The bare map is all matte, and a matte face gets the
      // same from the hemisphere light with the gradient's mean round it added: no bake, and no environment lookup in any pixel.
      if (!scene.environment) for (const [c, top] of [[hemi.color, 0.75], [hemi.groundColor, 0.25]] as const)
        c.add(new THREE.Color(HAZE).lerp(new THREE.Color(ZENITH), top).multiplyScalar((l.env * Math.PI) / hemi.intensity));
      scene.environmentIntensity = l.env;
      fog.color.set(l.haze);
      groundTint.value.fromArray(l.tint);
      if (!g.sky) scene.background = dark ? (night ??= gradient(DUSK)) : day;
    },
  };
}
