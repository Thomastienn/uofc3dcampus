// Night, with Sky and seasons on: lit rooms behind the windows, glowing street-lamp heads and their light on what stands under them.
// No real lights and no bloom: shader edits, all scaled by one shared night uniform.
import * as THREE from "three";
import { LAMPLIGHT, ROOMS } from "../../../../city/web/src/night.glsl.js";
import type { Stage } from "../../stage";
import { daylight, sunAt } from "../clock";
import { fragDecl, INSTANCE, world } from "../glsl";
import { lookDate, onClock, onDressed, onSurface, patch } from "../hooks";
import { WHOLE } from "./grade";
import { cityLights, FAR_LAMP, farLampU } from "./cityLights";
import { lampLight, lampU } from "./lampLight";
import { SWITCH } from "./windows/rooms";

/** How bright a lit room and the ground right under a lamp are, in the scene's light; on High the moon gives less (grade.ts) and they give more. */
const WINDOW = "mix(1.9, 3.8, cfNightHigh)", LAMP = "mix(1.4, 3.8, cfNightHigh)";
const highU = { value: 0 };

/** 0 by day (and always with Sky and seasons off), 1 at night; every edit here reads it. */
export const dark = { value: 0 };
/** Declare cfNight once: a trim-atlas lamp gets both the surface and the lamp edit. */
const decl = (frag: string) => (frag.includes("uniform float cfNight;") ? frag : frag.replace("#include <common>", "#include <common>\nuniform float cfNight;"));

/** The point in its building's frame (metres, z up from the ground floor, y north) and the building's own number. */
const roomVert = `
{${INSTANCE}
  cfRoomP = (lifeI * vec4(transformed, 1.0)).xyz - lifeI[3].xyz;
  cfRoomP = vec3(cfRoomP.x, -cfRoomP.z, cfRoomP.y);
  cfSeed = floor(mod(abs(lifeI[3].x * 3.7 + lifeI[3].z * 7.3), 97.0));
}`;

/** The share of m's fragment that is window, in GLSL; null: m has none. facade_trim's MR map has a window mask in R
 *  (models/_shared/make_trim.py): its mipmaps are the window coverage, so far facades dim smoothly instead of losing small windows. */
const windows = (m: THREE.Material) =>
  /^cf_glass_(?!spandrel)/.test(m.name) ? "1.0"
  : m.name === "facade_trim" && (m as THREE.MeshStandardMaterial).metalnessMap ? "\n#ifdef USE_METALNESSMAP\ntexelMetalness.r\n#else\n0.0\n#endif\n"
  : null;

/** Lit rooms behind m's windows, and lamplight on all of it. */
function lit(m: THREE.Material) {
  if (m instanceof THREE.MeshBasicMaterial) return;
  const pane = m instanceof THREE.MeshStandardMaterial ? windows(m) : null;
  patch(m, pane ? "night" + pane : "night", (s) => {
    world(s);
    s.uniforms.cfNight = dark;
    Object.assign(s.uniforms, lampU, farLampU, { cfNightHigh: highU });
    s.fragmentShader = decl(s.fragmentShader);
    fragDecl(s, `uniform float cfNightHigh; uniform sampler2D cfLampMap;${LAMPLIGHT}${FAR_LAMP}`);
    if (pane) {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 cfRoomP;\nflat varying float cfSeed;")
        .replace("#include <project_vertex>", "#include <project_vertex>\n#ifndef CF_PANES\n" + roomVert + "\n#endif");
      fragDecl(s, `varying vec3 cfRoomP;\nflat varying float cfSeed;${ROOMS}\n#ifndef CF_PANES\n${SWITCH}\n#endif`);
      s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      #ifndef CF_PANES // else glass.ts lights the rooms it draws behind the panes
      if (cfNight > 0.0 && gl_FrontFacing) {
        float cfWin = ${pane};
        vec3 cfN = inverseTransformDirection(nonPerturbedNormal, viewMatrix), cfD = normalize(vLifeW - cameraPosition);
        vec3 cfRoom = rooms(cfRoomP, vec3(cfN.x, -cfN.z, cfN.y), vec3(cfD.x, -cfD.z, cfD.y), cfSeed);
        // each room as ROOMS cuts them, 5 m wide and 4 high, has its own moment to light up
        vec2 cfQ = vec2(abs(cfN.z) > abs(cfN.x) * 1.07 ? cfRoomP.x : cfRoomP.y + 500.0, cfRoomP.z) / vec2(5.0, 4.0), cfPx = fwidth(cfQ);
        float cfFew = abs(cfN.y) > 0.75 ? 1.0 : smoothstep(0.25, 0.9, max(cfPx.x, cfPx.y)); // a skylight is over many rooms, and from afar only their mean shows
        float cfOn = mix(cfSwitched(roomHash(vec3(floor(cfQ), cfSeed + 57.0)), cfNight), cfAwake(cfNight), cfFew);
        totalEmissiveRadiance += cfOn * cfWin * cfRoom * ${WINDOW} * mix(vec3(1.0), vec3(1.15, 0.86, 0.5), cfNightHigh);
      }
      #endif`);
    }
    s.fragmentShader = s.fragmentShader.replace(WHOLE, (at) => `if (cfNight > 0.0) outgoingLight += cfNight * ${LAMP} * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.55 * cfNightHigh * smoothstep(0.0, 0.3, 1.0 - max(diffuseColor.r, diffuseColor.b) / max(diffuseColor.g, 1e-3))) * (lampAt(cfLampMap, vLifeW, inverseTransformDirection(normal, viewMatrix).y) + cfNightHigh * farLampAt(vLifeW));\n${at}`);
  });
}

/** The lamp lens (models/_props/propparts.py LAMP_LENS, warm white) by its vertex colour: the poles are black or galvanised, the banners redder. */
const lens = /* glsl */ `
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
totalEmissiveRadiance += cfNight * step(0.7, vColor.r) * step(vColor.r * 0.8, vColor.g) * step(vColor.b, vColor.r * 0.95) * vec3(1.0, 0.8, 0.55) * 4.0;
#endif`;
const LAMPS = /\/(road_)?lamp\.glb$/;

export function night(st: Stage) {
  onSurface(lit);
  const done = new WeakSet<THREE.Material>();
  const city = cityLights(st, dark), shine = lampLight(st, city.heads);
  onDressed((url, ims) => {
    if (!LAMPS.test(url)) return;
    shine(url, ims);
    const m = ims[0].material as THREE.Material;
    if (done.has(m)) return;
    done.add(m);
    patch(m, "lamp", (s) => {
      s.uniforms.cfNight = dark;
      s.fragmentShader = decl(s.fragmentShader)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + lens);
    });
  });
  const update = () => {
    dark.value = 1 - daylight(sunAt(lookDate()).elevation);
    highU.value = +(st.graphics().lighting && !st.graphics().ultra);
    city.update();
    st.redraw();
  };
  update();
  setInterval(update, 60e3);
  st.onLevel(update);
  onClock(update);
}
