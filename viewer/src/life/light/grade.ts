// The look every level but very low shares with Ultra: the photo city's sun and sky (data/ultra/light.json) on the app's outdoor surfaces,
// then its film curve. It goes on what surface() marks, so floor plans, routes, signs and rooms keep their exact colours; on Ultra
// itself it is off, as the city is graded there already (city/web/src/post.js).
import * as THREE from "three";
import { groundTint } from "../../lighting/look.ts";
import { satUniforms } from "../../map/ground/satellite.ts";
import { cityLight } from "../../ultra/light.ts";
import { bare } from "../clock.ts";
import { fragDecl } from "../glsl.ts";
import { lookDate, onSurface, patch } from "../hooks.ts";
import { film } from "./film.ts";
import { glass, glassU, PANE } from "./glass.ts";
import { bright, CLEAR, greyed } from "./overcast.ts";
import { mirrorU } from "./windows/mirror.ts";

/** The city's sun irradiance and mean sky radiance on the summer morning it was baked for. */
const SUN = [4.6, 4.14, 3.496], SKY = [0.466, 0.645, 0.982];
/** Share of the sky the ground sees between buildings and trees (the city has it baked), and what sunlit ground sends back up. */
const OPEN = 0.76, BOUNCE = [0.195, 0.19, 0.165];

/** Light on open ground on a summer noon, and the most the exposure opens for less. */
const NOON = 4, EV_MAX = 1.6;

/** What `cool` adds to the sky's light: under a low sun only the sunlit side goes gold, the shade is lit by the blue overhead. */
const COOL = [-0.2, -0.02, 0.3];

/** Mean radiance of the sky a pane mirrors, low and high, on that morning. */
const PANE_LOW = [1.0, 1.08, 1.2], PANE_TOP = [0.34, 0.5, 0.78];

const on = satUniforms.cfSatFilm;
export const u = { cfGrade: on, cfSunK: { value: new THREE.Vector3(1, 1, 1) }, cfSkyE: { value: new THREE.Vector3() }, cfBounceE: { value: new THREE.Vector3() }, cfMist: { value: 0 }, cfSunAt: { value: new THREE.Vector3(0, 1, 0) },
  // for frame/sunTrace.ts: where the shadows come from, how dark the sun's own are, and how strong its shafts
  cfSunFrom: { value: new THREE.Vector3(0, 1, 0) }, cfSunShade: { value: 0 }, cfShafts: { value: 0 }, cfDark: { value: 0 },
  cfAir: { value: new THREE.Vector3(1, 1, 1) } }; // the horizon's haze over the app's, for skyDome.ts too

/** Haze under a high sun is blue and darker than the clouds: near white, the far land ends in a bank of fog. As the screen's colours, which three mixes fog in. */
const AIR = [0.86, 0.905, 0.945];

const DECL = `uniform float cfGrade, cfMist, cfDark; uniform vec3 cfSunAt, cfAir; // cfDark: 1 by night
uniform vec3 cfSunK, cfSkyE, cfBounceE; // over the app's sun; irradiance from above and from below
/** The aerial has its own shade in it, lit by blue sky alone: dark blue there is paving or, soft, grass, in our shade already. */
vec3 cfUnshade(vec3 c, float soft) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float k = smoothstep(0.0, 0.4, (c.b - c.r) / max(c.b, 1e-3)) * (1.0 - smoothstep(0.08, 0.2, l));
  return mix(c, 1.5 * l * mix(vec3(1.02, 1.0, 0.93), vec3(0.75, 1.17, 0.42), soft), k);
}
${film.glsl}
/** Living green is a little duller than the film curve leaves it, and its shade is lighter: light goes through leaves. By night no light does,
 *  and the eye sees hardly any green. In and out: linear sRGB. */
vec3 cfLook(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), leaf = smoothstep(0.02, 0.3, (c.g - max(c.r, c.b)) / max(c.g, 1e-3));
  c = mix(vec3(l), c, mix(1.0, mix(0.9 - 0.18 * smoothstep(0.12, 0.4, l), 0.35, cfDark), leaf)) * mix(vec3(1.0), mix(vec3(1.85, 1.8, 1.6), vec3(0.75, 0.85, 1.05), cfDark), leaf * (1.0 - smoothstep(0.05, 0.3, l)));
  c *= mix(vec3(1.0), vec3(0.72, 0.95, 1.4), cfDark * (1.0 - smoothstep(0.0, 0.03, c.r - c.b))); // what no lamp lights is blue
  return max(c, 0.0);
}
/** The clear air between: over d metres it takes light out and puts the sky's in, blue most of all, so that the far land turns blue and pale.
 *  Past some 12 km it is the horizon's own colour. */
vec3 cfThrough(vec3 c, vec3 sky, float d) {
  vec3 left = exp(-d * vec3(6.5e-5, 9.5e-5, 1.5e-4));
  return c * left + sky * mix(vec3(0.72, 0.86, 1.04), cfAir, smoothstep(3000.0, 12000.0, d)) * (1.0 - left);
}`;

/** Where the lit colour is whole: before the map modes paint over it (campus/modes/zoneShader.ts), so legend colours stay true. */
export const WHOLE = /if \(cfZone > 0\.5\) \{|#include <opaque_fragment>/;

/** Register after the other surface edits (life.ts), so what they add to the light is graded too. */
export function grade() {
  onSurface((m) => {
    if (m instanceof THREE.MeshBasicMaterial) return;
    patch(m, "grade", (s) => {
      Object.assign(s.uniforms, u);
      const pane = m instanceof THREE.MeshStandardMaterial && glass(m, s) ? PANE : "";
      fragDecl(s, DECL);
      const has = (code: string) => s.fragmentShader.includes(code);
      const aerial = m.defines?.GROUND !== undefined ? "1.0 - lifeIsWater(lifeBase)" : has("vec4 cfRoofAerial") ? "cfRoofAerial.a" : "";
      s.fragmentShader = s.fragmentShader
        .replace("#include <emissivemap_fragment>", `${aerial ? `if (cfGrade > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, cfUnshade(diffuseColor.rgb, ${aerial === "cfRoofAerial.a" ? "0.0" : "lifeIsSoft(lifeBase)"}), ${aerial});` : ""}
        #include <emissivemap_fragment>`)
        .replace("#include <lights_fragment_end>", `if (cfGrade > 0.5) {
          float cfUp = 0.5 + 0.5 * inverseTransformDirection(normal, viewMatrix).y;
          irradiance = mix(cfBounceE, cfSkyE, cfUp * cfUp); // squared: what stands round a wall hides half its sky
          iblIrradiance = vec3(0.0);
          reflectedLight.directDiffuse *= cfSunK;
          reflectedLight.directSpecular *= cfSunK;
        }
        #if defined( STANDARD )
          if (cfGrade > 0.5) radiance = 0.5 * mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, 0.35); // metal mirrors the buildings and trees round it too, not the blue sky alone
          ${pane}
        #endif
        #include <lights_fragment_end>`)
        .replace(WHOLE, (at) => `if (cfGrade > 0.5) outgoingLight = cfLook(cfFilm(outgoingLight));\n${at}`)
        .replace("#include <tonemapping_fragment>", `vec3 cfDone = gl_FragColor.rgb;
        #include <tonemapping_fragment>
        if (cfGrade > 0.5) gl_FragColor.rgb = cfDone;`)
        // clear summer air, as the city's: the haze waits for the horizon, and leaves the far land its colour unless seen from high up,
        // where its edge must melt into the sky (skyDome.ts)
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
/** Light for the sun at `real` (elevation e degrees) with shadows from `from`, under the clouds `o`, its shade cooler by `cool` (0..1); `sun` is the app's light, set for the same moment. */
export function setGrade(real: V3, e: number, from: V3, sun: THREE.DirectionalLight, o = CLEAR, cool = 0) {
  const l = cityLight(real, e, from), app = sun.color.toArray().map((c) => c * sun.intensity);
  const low = Math.min(1, Math.max(0, (18 - e) / 8)), warm = [1.12 + 2.03 * low, 1.05 + 1.65 * low, 0.94 + 0.3 * low]; // the sun a camera exposes for: strong, and gold when low
  const clear = SUN.map((v, i) => v * l.sunE[i] * warm[i]), blue = SKY.map((v, i) => v * l.skyE[i] * Math.PI * OPEN * (1 + 0.45 * low) * (1 + COOL[i] * cool));
  // a closed sky gives all the light the ground gets, sun's share and all; a trace of sun stays, so walls still have a lit side
  const sun0 = clear.map((v) => v * (1 - 0.93 * o.grey)), whole = bright(clear) * from.y + bright(blue), sky0 = greyed(blue, o, (o.light * whole) / bright(blue));
  // a camera opens up as the day darkens, half way: the evening stays an evening, and what stands in it can be seen. Not by night, which the lit windows need dark
  const open = Math.min(EV_MAX, Math.max(1, Math.sqrt(NOON / (bright(sun0) * from.y + bright(sky0))))), ev = 1 + (open - 1) * Math.min(1, Math.max(0, (e + 2) / 8)), sunE = sun0.map((v) => v * ev), skyE = sky0.map((v) => v * ev);
  const up = sunE.map((v, i) => v * from.y + skyE[i]); // on flat open ground
  on.value = 1;
  u.cfSunFrom.value.set(from.x, from.y, from.z);
  u.cfSunShade.value = 0.6 * Math.min(1, Math.max(0, e / 5)) * (1 - o.grey);
  u.cfDark.value = Math.min(1, Math.max(0, (-2 - e) / 6));
  u.cfShafts.value = (0.35 + 0.35 * low) * Math.min(1, Math.max(0, (38 - e) / 14)) *Math.min(1, Math.max(0, (e + 1) / 3)) * (1 - o.grey);
  u.cfMist.value = 0.75 * low * Math.min(1, Math.max(0, (e + 1) / 4)) * (1 - o.grey);
  u.cfAir.value.fromArray(AIR.map((v) => 1 - (1 - v) * (1 - low) * (1 - o.grey)));
  u.cfSunAt.value.set(real.x, real.y, real.z);
  u.cfSunK.value.fromArray(sunE.map((v, i) => (app[i] > 0 ? v / app[i] : 1)));
  u.cfSkyE.value.fromArray(skyE);
  u.cfBounceE.value.fromArray(up.map((v, i) => v * BOUNCE[i]));
  glassU.cfPaneLow.value.fromArray(greyed(PANE_LOW.map((v, i) => v * ev * l.uSkyH[i]), o));
  glassU.cfPaneTop.value.fromArray(greyed(PANE_TOP.map((v, i) => v * ev * l.uSkyTop[i]), o, 1.3 * o.light));
  glassU.cfPaneFloor.value.fromArray(up.map((v) => v / Math.PI));
  mirrorU.cfPaneSun.value.fromArray(sunE.map((v) => v / Math.PI));
  mirrorU.cfPaneSky.value.fromArray(skyE.map((v) => v / Math.PI));
  mirrorU.cfPaneBare.value = bare(lookDate());
  groundTint.value.fromArray(up.map((v) => v / Math.PI)); // the ground below high takes no light: this is its light
}
export const noGrade = () => void (on.value = u.cfSunShade.value = u.cfShafts.value = 0);
