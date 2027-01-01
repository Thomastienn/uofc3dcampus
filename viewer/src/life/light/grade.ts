// The look every level but very low shares with Ultra: the photo city's sun and sky (data/ultra/light.json) on the app's outdoor surfaces,
// then its film curve. It goes on what surface() marks, so floor plans, routes, signs and rooms keep their exact colours; on Ultra
// itself it is off, as the city is graded there already (city/web/src/post.js).
import * as THREE from "three";
import { AROUND, aroundSun, aroundU } from "../../lighting/around.ts";
import { groundTint } from "../../lighting/look.ts";
import { satUniforms } from "../../map/ground/satellite.ts";
import { cityLight } from "../../ultra/light.ts";
import { bare } from "../clock.ts";
import { fragDecl } from "../glsl.ts";
import { lookDate, onSurface, patch, snowCover } from "../hooks.ts";
import { film } from "./film.ts";
import { glass, glassU, PANE } from "./glass.ts";
import { bright, CLEAR, greyed } from "./overcast.ts";
import { sunSky } from "./sunSky.ts";
import { mirrorU } from "./windows/mirror.ts";

/** What sunlit ground sends back up, bare and under snow, with the plowed roads in it. */
const BOUNCE = [0.195, 0.19, 0.165], BOUNCE_SNOW = [0.54, 0.56, 0.59];

/** Mean radiance of the sky a pane mirrors, low and high, on that morning. */
const PANE_LOW = [1.0, 1.08, 1.2], PANE_TOP = [0.34, 0.5, 0.78];

const on = satUniforms.cfSatFilm;
export const u = { cfGrade: on, cfSunK: { value: new THREE.Vector3(1, 1, 1) }, cfSkyE: { value: new THREE.Vector3() }, cfBounceE: { value: new THREE.Vector3() }, cfMist: { value: 0 }, cfSunAt: { value: new THREE.Vector3(0, 1, 0) },
  // for frame/sunTrace.ts: where the shadows come from, how much of the sun they take, the sun's light and the ground's over the sky's, and how strong its shafts
  cfSunFrom: { value: new THREE.Vector3(0, 1, 0) }, cfSunShade: { value: 0 }, cfSunOver: { value: new THREE.Vector2(1, 0.2) }, cfShafts: { value: 0 }, cfDark: { value: 0 }, cfWhite: { value: 0 },
  cfAir: { value: new THREE.Vector3(1, 1, 1) } }; // the horizon's haze over the app's, for skyDome.ts too

/** Haze under a high sun is blue and darker than the clouds: near white, the far land ends in a bank of fog. As the screen's colours, which three mixes fog in. */
const AIR = [0.77, 0.86, 0.95];

const DECL = `uniform float cfGrade, /* 2: for lighting/around.ts, without the film */ cfMist, cfDark, cfWhite; uniform vec3 cfSunAt, cfAir; // cfDark: 1 by night
uniform vec3 cfSunK, cfSkyE, cfBounceE; // over the app's sun; irradiance from above and from below
/** The aerial has its own shade in it, lit by blue sky alone: dark blue there is paving or, soft, grass, in our shade already. */
vec3 cfUnshade(vec3 c, float soft) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float k = smoothstep(0.0, 0.4, (c.b - c.r) / max(c.b, 1e-3)) * (1.0 - smoothstep(0.08, 0.2, l));
  return mix(c, 1.5 * l * mix(vec3(1.02, 1.0, 0.93), vec3(0.75, 1.17, 0.42), soft), k);
}
${film.glsl}
/** Living green is a little duller than the film curve leaves it, and its shade is lighter: light goes through leaves. By night the eye sees hardly any green,
 *  and crowns are dim, not holes. In and out: linear sRGB. */
vec3 cfLook(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), leaf = smoothstep(0.02, 0.3, (c.g - max(c.r, c.b)) / max(c.g, 1e-3));
  float rich = 1.0 - min(c.r, min(c.g, c.b)) / max(max(c.r, max(c.g, c.b)), 1e-3);
  float dull = smoothstep(0.0, 0.2, rich) * (1.0 - smoothstep(0.25, 0.85, rich)); // what is colourful already needs no more (gold leaves and lawns went neon), and grey stays grey
  c = mix(vec3(l), c, mix(mix(1.1 + 0.25 * dull, 1.0, cfDark), mix(1.03 + 0.15 * dull, 0.35, cfDark), leaf)) * mix(vec3(1.0), mix(vec3(1.85, 1.8, 1.6), vec3(1.15, 1.3, 1.55), cfDark), leaf * (1.0 - smoothstep(0.05, 0.3, l)));
  c *= mix(vec3(1.0), vec3(0.72, 0.95, 1.4), cfDark * (1.0 - smoothstep(0.0, 0.03, c.r - c.b))); // what no lamp lights is blue
  // an eye used to the dark still sees the shape of a parked car or a crown, where the film curve's foot is black: the darkest gets the most
  c = c * (1.0 + 0.9 * cfDark * (1.0 - smoothstep(0.0, 0.05, l))) + cfDark * vec3(0.0016, 0.0022, 0.0034);
  // paper: what the sun lights full on comes out white, as in a photograph. The film curve's long shoulder keeps white paint in the sun at a light grey
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(c * (1.0 + cfWhite * smoothstep(0.28, 0.72, l)), 0.0);
}
/** The clear air between: over d metres it takes light out and puts the sky's in, blue most of all, so that the far land turns blue and pale.
 *  Past some 12 km it is the horizon's own colour. Under grey clouds and a low sun it is not blue (cfAir). */
vec3 cfThrough(vec3 c, vec3 sky, float d) {
  vec3 left = exp(-d * vec3(7e-5, 1.05e-4, 1.8e-4));
  return c * left + sky * mix(1.0 - vec3(0.58, 0.38, 0.05) * clamp((1.0 - cfAir.r) / ${(1 - AIR[0]).toFixed(3)}, 0.0, 1.0), cfAir, smoothstep(3000.0, 14000.0, d)) * (1.0 - left);
}
${AROUND}`;

/** Where the lit colour is whole: before the map modes paint over it (campus/modes/zoneShader.ts), so legend colours stay true. */
export const WHOLE = /if \(cfZone > 0\.5\) \{|#include <opaque_fragment>/;

/** Register after the other surface edits (life.ts), so what they add to the light is graded too. */
export function grade() {
  onSurface((m) => {
    if (m instanceof THREE.MeshBasicMaterial) return;
    patch(m, "grade", (s) => {
      Object.assign(s.uniforms, u, aroundU);
      const pane = m instanceof THREE.MeshStandardMaterial && glass(m, s) ? PANE : "";
      fragDecl(s, DECL);
      const has = (code: string) => s.fragmentShader.includes(code);
      const aerial = m.defines?.GROUND !== undefined ? "1.0 - lifeIsWater(lifeBase)" : has("vec4 cfRoofAerial") ? "cfRoofAerial.a" : "";
      s.fragmentShader = s.fragmentShader
        .replace("#include <emissivemap_fragment>", `${aerial ? `if (cfGrade > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, cfUnshade(diffuseColor.rgb, ${aerial === "cfRoofAerial.a" ? "0.0" : "lifeIsSoft(lifeBase)"}), ${aerial});` : ""}
        #include <emissivemap_fragment>`)
        .replace("#include <lights_fragment_end>", `if (cfGrade > 0.5) {
          irradiance = cfAround(vLifeW, inverseTransformDirection(normal, viewMatrix));
          iblIrradiance = vec3(0.0);
          reflectedLight.directDiffuse *= cfSunK;
          reflectedLight.directSpecular *= cfSunK;
        }
        #if defined( STANDARD )
          if (cfGrade > 0.5) radiance = 0.5 * mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, 0.35); // metal mirrors the buildings and trees round it too, not the blue sky alone
          ${pane}
        #endif
        #include <lights_fragment_end>`)
        .replace(WHOLE, (at) => `if (cfGrade > 0.5 && cfGrade < 1.5) outgoingLight = cfLook(cfFilm(outgoingLight));\n${at}`)
        .replace("#include <tonemapping_fragment>", `vec3 cfDone = gl_FragColor.rgb;
        #include <tonemapping_fragment>
        if (cfGrade > 0.5) gl_FragColor.rgb = cfDone;`)
        // summer air: far land pales little by little (cfThrough), and the haze itself waits for the horizon, where the land's edge must
        // melt into the sky (skyDome.ts)
        .replace("#include <fog_fragment>", `#ifdef USE_FOG
          float cfHaze = smoothstep(fogNear, fogFar, vFogDepth);
          if (cfGrade > 0.5) gl_FragColor.rgb = cfThrough(gl_FragColor.rgb, fogColor, vFogDepth); // contrast and colour go from the first kilometre on: the eye reads size by it
          gl_FragColor.rgb = mix(gl_FragColor.rgb, cfGrade > 0.5 ? fogColor * cfAir : fogColor, cfGrade > 0.5 ? max(cfHaze * cfHaze * cfHaze * mix(0.72, 1.0, smoothstep(150.0, 500.0, cameraPosition.y)), smoothstep(5000.0, 16000.0, vFogDepth)) : cfHaze); // the land's edge is the sky's own colour
          if (cfGrade > 0.5 && cfMist > 0.0) { // a low sun lights the air: more of it toward the sun, and near the ground
            vec3 cfTo = vLifeW - cameraPosition; float cfD = length(cfTo), cfAt = max(dot(cfTo / cfD, cfSunAt), 0.0);
            float cfAir = cfMist * (1.0 - exp(-cfD / 1500.0)) * (0.35 + 0.65 * pow(cfAt, 3.0)) * exp(-max(vLifeW.y, 0.0) / 90.0);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(0.62, 0.55, 0.5), vec3(1.0, 0.72, 0.42), cfAt * cfAt), cfAir);
          }
        #endif`);
    });
  });
}

type V3 = { x: number; y: number; z: number };
/** Light for the sun at `real` (elevation e degrees) with shadows from `from`, under the clouds `o`, its shade cooler by `cool` (0..1), the night's own light times `moon`, sunlit white this much brighter than the film has it; `sun` is the app's light, set for the same moment. */
export function setGrade(real: V3, e: number, from: V3, sun: THREE.DirectionalLight, o = CLEAR, cool = 0, moon = 1, white = 0) {
  const snow = snowCover(lookDate());
  const l = cityLight(real, e, from), app = sun.color.toArray().map((c) => c * sun.intensity);
  const dark = Math.min(1, Math.max(0, (-2 - e) / 6)), { sunE, skyE, ev, low } = sunSky(l, e, from.y, o, cool, snow);
  for (const E of [sunE, skyE]) E.forEach((v, i) => (E[i] = v * (1 + (moon - 1) * dark)));
  const up = sunE.map((v, i) => v * from.y + skyE[i]); // on flat open ground
  on.value = 1;
  aroundSun(e);
  u.cfSunFrom.value.set(from.x, from.y, from.z);
  u.cfSunShade.value = 0.85 * Math.min(1, Math.max(0, e / 5));
  u.cfDark.value = dark;
  u.cfWhite.value = white * (1 - dark) * (1 - o.grey);
  u.cfShafts.value = (0.35 + 0.35 * low) * Math.min(1, Math.max(0, (38 - e) / 14)) *Math.min(1, Math.max(0, (e + 1) / 3)) * (1 - o.grey);
  u.cfMist.value = 0.75 * low * Math.min(1, Math.max(0, (e + 1) / 4)) * (1 - o.grey);
  u.cfAir.value.fromArray(AIR.map((v) => 1 - (1 - v) * (1 - low) * (1 - o.grey)));
  u.cfSunAt.value.set(real.x, real.y, real.z);
  u.cfSunK.value.fromArray(sunE.map((v, i) => (app[i] > 0 ? v / app[i] : 1)));
  u.cfSkyE.value.fromArray(skyE);
  const back = up.map((v, i) => v * (BOUNCE[i] + (BOUNCE_SNOW[i] - BOUNCE[i]) * snow));
  u.cfBounceE.value.fromArray(back);
  u.cfSunOver.value.set(bright(sunE) / bright(skyE), bright(back) / bright(skyE));
  glassU.cfPaneLow.value.fromArray(greyed(PANE_LOW.map((v, i) => v * ev * l.uSkyH[i]), o));
  glassU.cfPaneTop.value.fromArray(greyed(PANE_TOP.map((v, i) => v * ev * l.uSkyTop[i]), o, 1.3 * o.light));
  glassU.cfPaneFloor.value.fromArray(up.map((v) => v / Math.PI));
  mirrorU.cfPaneSun.value.fromArray(sunE.map((v) => v / Math.PI));
  mirrorU.cfPaneSky.value.fromArray(skyE.map((v) => v / Math.PI));
  mirrorU.cfPaneBare.value = bare(lookDate());
  groundTint.value.fromArray(up.map((v) => v / Math.PI)); // the ground below high takes no light: this is its light
}
export const noGrade = () => void (on.value = u.cfSunShade.value = u.cfShafts.value = 0);
