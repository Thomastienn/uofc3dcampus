// Windows on every level that grade.ts lights: dark rooms behind a neutral pane that mirrors the sky, the skyline and the ground out
// front, a little differently from pane to pane. The models' glass is a blue metal, which reflected a blue sky as flat blue paint.
// High knows the real panes (windows/cut.ts, define CF_PANES): each has its own tilt, a room behind it and, where the model has none, a frame.
import * as THREE from "three";
import { fragDecl, INSTANCE, world } from "../glsl.ts";
import { satUniforms } from "../../map/ground/satellite.ts";
import { SAT_GLSL } from "../../map/ground/satelliteGlsl.ts";
import { snowU } from "../winter/snow.ts";
import { GLASS } from "./windows/panes.ts";
import { MIRROR, mirrorU } from "./windows/mirror.ts";
import { FRAMES_GLSL, ROOM } from "./windows/rooms.ts";

/** Colour a pane mirrors: the sky low and high, and the light flat open ground gives back per unit of its own colour. grade.ts sets them. */
export const glassU = { cfPaneLow: { value: new THREE.Vector3() }, cfPaneTop: { value: new THREE.Vector3() }, cfPaneFloor: { value: new THREE.Vector3() } };

/** The share of m's fragment that is window, in GLSL; null: m has none. facade_trim's MR map has a window mask in R (models/_shared/make_trim.py). */
const share = (m: THREE.Material) =>
  GLASS.test(m.name) ? "1.0"
  : m.name === "facade_trim" && (m as THREE.MeshStandardMaterial).metalnessMap ? "\n#ifdef USE_METALNESSMAP\nsmoothstep(0.25, 0.75, texelMetalness.r)\n#else\n0.0\n#endif\n"
  : null;

const DECL = `uniform vec3 cfPaneLow, cfPaneTop, cfPaneFloor;
uniform float cfPaneSnow;
/** What the pane mirrors from world point p along r. */
vec3 cfMirror(vec3 p, vec3 r) {
  float up = max(r.y, 0.0);
  vec3 sky = mix(cfPaneLow, cfPaneTop, smoothstep(0.0, 0.5, up));
  sky = mix(sky, cfPaneLow * 1.1, 0.7 * smoothstep(0.5, 0.68, lifeN(r.xz / (up + 0.25) * 0.09).r)); // clouds
  // the ground where the ray lands, from the aerial: lawns, paths and roofs across the street
  vec2 at = p.xz + r.xz * max(p.y, 3.0) / max(-r.y, 0.02);
  vec2 uv = (at - cfSatBounds.xy) / cfSatBounds.zw;
  vec3 floorC = mix(vec3(0.09, 0.1, 0.075), cfSatLit(textureLod(cfSatMap, uv, 1.5).rgb), cfSatOn * cfSatEdge(uv));
  floorC = mix(floorC, vec3(0.6), 0.8 * cfPaneSnow) * cfPaneFloor;
  // trees and buildings stand over the horizon, higher here and lower there
  float line = 0.04 + 0.16 * lifeN(vec2(atan(r.x, r.z) * 0.6, 0.3) + floor(p.xz / 40.0) * 0.17).g;
  vec3 land = mix(floorC, vec3(0.055, 0.06, 0.05) * cfPaneFloor, smoothstep(-0.12, 0.0, r.y));
  return mix(land, sky, smoothstep(line - 0.05, line + 0.02, r.y));
}`;

const PANE_VERT = `attribute vec4 cfPaneAt, cfRoomAt, cfPaneId; // windows/cut.ts
varying vec4 cfAt; // m on the pane and on its room's front
flat varying vec4 cfSize, cfId;
flat varying float cfBase;`;
/** By pane, before <lights_physical_fragment>. What shows through or in the glass is light of its own; what the sun lights behind it is
 *  its diffuse colour, so the shadows on the pane hold for it too. */
const BY_PANE = `
  vec3 cfT = abs(cfPaneN.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(cfPaneN.z, 0.0, -cfPaneN.x)), cfB = cross(cfPaneN, cfT);
  vec3 cfRay = normalize(vLifeW - cameraPosition), cfSunW = vec3(0.0, 1.0, 0.0);
  #if NUM_DIR_LIGHTS > 0
    cfSunW = inverseTransformDirection(directionalLights[0].direction, viewMatrix);
  #endif
  vec2 at = cfAt.xy, size = cfSize.xy, dp = fwidth(at);
  float px = max(dp.x, dp.y), near = 1.0 - smoothstep(0.3, 0.9, px / min(size.x, size.y)), ang = length(fwidth(cfRay));
  int bars = int(cfId.z + 0.5);
  vec4 edge = vec4(at.x, size.x - at.x, at.y, size.y - at.y), own = edge + 9.0 * vec4(bars & 1, (bars >> 1) & 1, (bars >> 2) & 1, (bars >> 3) & 1);
  float in1 = min(own.x, own.y), in2 = min(own.z, own.w), wide = min(0.055, 0.12 * min(size.x, size.y));
  float frame = max(cfAA(wide - in1, dp.x), cfAA(wide - in2, dp.y));
  // no two panes stand quite alike, and each is a little hollow or full
  vec3 k = vec3(cfH(cfId.xy), cfH(cfId.xy + 17.0), cfH(cfId.yx + 43.0));
  vec2 lean = near * ((k.xy - 0.5) * 0.02 + (k.z - 0.4) * 0.014 * (2.0 * at / size - 1.0));
  vec3 mirrorN = normalize(cfPaneN + cfT * lean.x + cfB * lean.y);
  float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), cosI = clamp(-dot(cfRay, cfPaneN), 0.0, 1.0);
  float back = min(0.13 + 0.45 * l, 0.3);
  back += (1.0 - back) * pow(1.0 - cosI, 5.0);
  vec3 through = mix(vec3(1.0), diffuseColor.rgb / max(l, 0.01), 0.5) * vec3(0.86, 0.96, 1.0) * (0.55 + 0.9 * sqrt(l)) * (1.0 - back), glow, sunny;
  if (cfSize.z > 0.0) {
    vec3 ray = vec3(dot(cfRay, cfT), dot(cfRay, cfB), cosI), sun = vec3(dot(cfSunW, cfT), dot(cfSunW, cfB), dot(cfSunW, cfPaneN));
    vec2 id = cfId.yw / 255.0;
    cfRoom(cfAt.zw, cfSize.zw, ray, sun, id, px, cfPaneSky, cfNight, glow, sunny);
    float drop = cfBlind(id, k.x, cfSize.w), blind = cfAA(cfAt.w - (cfSize.w - 0.45 - drop), dp.y) * step(0.01, drop);
    float slat = mix(0.86, 0.72 + 0.28 * abs(fract(cfAt.w / 0.05) * 2.0 - 1.0), 1.0 - smoothstep(0.012, 0.03, dp.y));
    glow = mix(glow, vec3(0.55, 0.54, 0.5) * slat * (cfPaneSky * 0.32 + dot(glow, vec3(0.33)) * 0.3 + cfRoomLit(id, cfNight) * vec3(0.5, 0.35, 0.18) * step(0.35, k.y * 0.2 + id.y)), blind);
    sunny = mix(sunny, vec3(0.27, 0.26, 0.23) * slat, blind);
  } else glow = cfPaneSky * 0.2 + cfNight * vec3(0.19, 0.13, 0.07), sunny = vec3(0.12);
  // the wall or the bars stand proud of the glass and shade its rim
  float rim = 0.55 + 0.45 * smoothstep(0.0, 0.14, min(min(edge.x, edge.y), edge.w));
  glow *= rim, sunny *= rim;
  vec3 seen = cfMirrorAt(vLifeW, reflect(cfRay, mirrorN), cfPaneN, cfBase, ang, cfSunW);
  totalEmissiveRadiance += (1.0 - frame) * (through * glow + back * seen);
  // the frame's inner edge is cut at a slant, so one side is lit and one is not
  vec2 slant = vec2(own.x < own.y ? 1.0 : -1.0, own.z < own.w ? 1.0 : -1.0) * vec2(step(in1, in2), step(in2, in1)) * step(0.6 * wide, min(in1, in2)) * near;
  normal = normalize(mix(normal, (viewMatrix * vec4(cfPaneN + 0.9 * (cfT * slant.x + cfB * slant.y), 0.0)).xyz, frame));
  ${FRAMES_GLSL}
  diffuseColor.rgb = mix(through * sunny, cfFrames[clamp(bars >> 4, 0, 3)], frame);
  metalnessFactor = 0.0;
  roughnessFactor = mix(0.05, 0.45, frame);
  cfGlassy = 1.0 - frame;`;

/** Edits m's shader for its windows; cfPane (0..1) is then the share of the fragment that is glass. False: it has none. */
export function glass(m: THREE.Material, s: THREE.WebGLProgramParametersWithUniforms) {
  const is = share(m);
  if (!is) return false;
  world(s);
  const known = GLASS.test(m.name); // only these have panes; a trim sheet's windows are painted on, and it has no picture slot left for the sky
  Object.assign(s.uniforms, satUniforms, glassU, { cfPaneSnow: snowU }, known ? mirrorU : {});
  fragDecl(s, SAT_GLSL);
  if (known) s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n#ifdef CF_PANES\n${PANE_VERT}\n#endif`)
    .replace("#include <project_vertex>", `#include <project_vertex>
      #ifdef CF_PANES
      {${INSTANCE}
        cfAt = 0.01 * vec4(cfPaneAt.xy, cfRoomAt.xy), cfSize = 0.01 * vec4(cfPaneAt.zw, cfRoomAt.zw), cfId = cfPaneId;
        cfBase = (modelMatrix * lifeI[3]).y;
      }
      #endif`);
  const byPane = known ? `
varying vec4 cfAt;
flat varying vec4 cfSize, cfId;
flat varying float cfBase;
${ROOM}${MIRROR}` : "";
  s.fragmentShader = s.fragmentShader
    .replace("void main() {", `${DECL}\n${byPane && `#ifdef CF_PANES${byPane}\n#endif`}\nvoid main() {`) // after SAT_GLSL, which a roof edit may have put in already
    // panes 1.5 m wide, a storey high, on one wall: each leans a hair its own way, and some have blinds down
    .replace("#include <lights_physical_fragment>", `float cfPane = ${is};
      if (cfGrade < 0.5) cfPane = 0.0;
      vec3 cfPaneN = inverseTransformDirection(normal, viewMatrix);
      float cfGlassy = 0.0;
      ${known ? `#ifdef CF_PANES
      if (cfPane > 0.0 && cfSize.x > 0.0) {${BY_PANE}
      } else
      #endif` : ""}
      if (cfPane > 0.0) {
        vec2 h = abs(cfPaneN.y) > 0.7 ? vec2(0.0, 1.0) : normalize(cfPaneN.xz);
        vec2 q = vec2(dot(vLifeW.xz, vec2(-h.y, h.x)) / 1.5, abs(cfPaneN.y) > 0.7 ? vLifeW.x / 1.5 : vLifeW.y / 3.8), c = floor(q);
        float near = 1.0 - smoothstep(0.25, 0.9, max(fwidth(q.x), fwidth(q.y)));
        float a = lifeTileHash(c + floor(dot(vLifeW.xz, h) / 3.0) * 7.0), b = lifeTileHash(c.yx + 31.7);
        cfPaneN = normalize(cfPaneN + near * 0.025 * (vec3(a, b, fract(a * 7.3 + b)) - 0.5));
        float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 tint = mix(vec3(1.0), diffuseColor.rgb / max(l, 0.01), 0.55);
        vec3 room = tint * vec3(0.85, 1.0, 1.2) * (0.03 + 0.07 * sqrt(l)) * (1.0 + 0.5 * near * (a - 0.5));
        room += near * step(0.85, b) * vec3(0.045, 0.045, 0.04) * smoothstep(0.35 * a, 0.35 * a + 0.03, fract(q.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, room, cfPane);
        metalnessFactor *= 1.0 - cfPane;
        roughnessFactor = mix(roughnessFactor, 0.08, cfPane);
      }
      #include <lights_physical_fragment>
      material.specularColor = mix(material.specularColor, vec3(0.2), cfPane * (1.0 - 0.6 * cfGlassy));
      material.specularColorBlended = mix(material.specularColorBlended, vec3(0.2), cfPane * (1.0 - 0.6 * cfGlassy));`);
  return true;
}
/** The mirrored light in place of three's reflection, before <lights_fragment_end>. */
export const PANE = `if (cfGlassy > 0.0) radiance = vec3(0.0); else if (cfPane > 0.0) radiance = mix(radiance, cfMirror(vLifeW, reflect(-inverseTransformDirection(geometryViewDir, viewMatrix), cfPaneN)), cfPane);`;
