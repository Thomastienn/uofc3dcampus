// The look every level but very low shares with Ultra: the photo city's sun and sky (data/ultra/light.json) on the app's outdoor surfaces,
// then its film curve. It goes on what surface() marks, so floor plans, routes, signs and rooms keep their exact colours; on Ultra
// itself it is off, as the city is graded there already (city/web/src/post.js).
import * as THREE from "three";
import { groundTint } from "../../lighting/look.ts";
import { satUniforms } from "../../map/ground/satellite.ts";
import { cityLight } from "../../ultra/light.ts";
import { fragDecl } from "../glsl.ts";
import { onSurface, patch } from "../hooks.ts";
import { film } from "./film.ts";

/** The city's sun irradiance and mean sky radiance on the summer morning it was baked for. */
const SUN = [4.6, 4.14, 3.496], SKY = [0.466, 0.645, 0.982];
/** Share of the sky the ground sees between buildings and trees (the city has it baked), and what sunlit ground sends back up. */
const OPEN = 0.9, BOUNCE = [0.2, 0.19, 0.14];

const on = satUniforms.cfSatFilm;
const u = { cfGrade: on, cfSunK: { value: new THREE.Vector3(1, 1, 1) }, cfSkyE: { value: new THREE.Vector3() }, cfBounceE: { value: new THREE.Vector3() } };

const DECL = `uniform float cfGrade;
uniform vec3 cfSunK, cfSkyE, cfBounceE; // over the app's sun; irradiance from above and from below
${film.glsl}`;

/** Where the lit colour is whole: before the map modes paint over it (campus/modes/zoneShader.ts), so legend colours stay true. */
const WHOLE = /if \(cfZone > 0\.5\) \{|#include <opaque_fragment>/;

/** Register after the other surface edits (life.ts), so what they add to the light is graded too. */
export function grade() {
  onSurface((m) => {
    if (m instanceof THREE.MeshBasicMaterial) return;
    patch(m, "grade", (s) => {
      Object.assign(s.uniforms, u);
      fragDecl(s, DECL);
      s.fragmentShader = s.fragmentShader
        .replace("#include <lights_fragment_end>", `if (cfGrade > 0.5) {
          float cfUp = 0.5 + 0.5 * inverseTransformDirection(normal, viewMatrix).y;
          irradiance = mix(cfBounceE, cfSkyE, cfUp * cfUp); // squared: what stands round a wall hides half its sky
          iblIrradiance = vec3(0.0);
          reflectedLight.directDiffuse *= cfSunK;
          reflectedLight.directSpecular *= cfSunK;
        }
        #if defined( STANDARD )
          if (cfGrade > 0.5) radiance *= 0.5; // glass mirrors the buildings and trees round it too, not the sky alone
        #endif
        #include <lights_fragment_end>`)
        .replace(WHOLE, (at) => `if (cfGrade > 0.5) outgoingLight = cfFilm(outgoingLight);\n${at}`)
        .replace("#include <tonemapping_fragment>", `vec3 cfDone = gl_FragColor.rgb;
        #include <tonemapping_fragment>
        if (cfGrade > 0.5) gl_FragColor.rgb = cfDone;`)
        // clear summer air, as the city's: the haze waits for the horizon
        .replace("#include <fog_fragment>", `#ifdef USE_FOG
          float cfHaze = smoothstep(fogNear, fogFar, vFogDepth);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, cfGrade > 0.5 ? cfHaze * cfHaze : cfHaze);
        #endif`);
    });
  });
}

type V3 = { x: number; y: number; z: number };
/** Light for the sun at `real` (elevation e degrees) with shadows from `from`; `sun` is the app's light, set for the same moment. */
export function setGrade(real: V3, e: number, from: V3, sun: THREE.DirectionalLight) {
  const l = cityLight(real, e, from), app = sun.color.toArray().map((c) => c * sun.intensity);
  const sunE = SUN.map((v, i) => v * l.sunE[i]), skyE = SKY.map((v, i) => v * l.skyE[i] * Math.PI * OPEN);
  const up = sunE.map((v, i) => v * from.y + skyE[i]); // on flat open ground
  on.value = 1;
  u.cfSunK.value.fromArray(sunE.map((v, i) => (app[i] > 0 ? v / app[i] : 1)));
  u.cfSkyE.value.fromArray(skyE);
  u.cfBounceE.value.fromArray(up.map((v, i) => v * BOUNCE[i]));
  groundTint.value.fromArray(up.map((v) => v / Math.PI)); // the ground below high takes no light: this is its light
}
export const noGrade = () => void (on.value = 0);
