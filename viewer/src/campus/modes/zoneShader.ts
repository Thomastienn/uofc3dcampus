// The map modes' colours on the ground and the buildings: one shader edit, off (one test of a uniform) in the normal map.
import * as THREE from "three";
import { fragDecl, world } from "../../life/glsl";
import { onSurface, patch } from "../../life/hooks";
import { RECT } from "./territory";

const STOPS = 6;
/** cfZone: 0 the normal map, 1 zones (zones.ts paints cfZoneMap), 2 ground coloured by its height, 3 zones on the ground only, 4 cfZoneMap's red (0 to 1) as cfStops' colours
 *  on the ground, in no light of the scene's own (sun/layer.ts). From 2 up the buildings are gray. */
export const zoneUniforms = {
  cfZone: { value: 0 },
  cfZoneMap: { value: null as THREE.Texture | null },
  cfZoneRect: { value: new THREE.Vector4(...RECT) },
  /** Ground colours at cfStep.x + k * cfStep.y world metres up, blended between. */
  cfStops: { value: Array.from({ length: STOPS }, () => new THREE.Color()) },
  cfStep: { value: new THREE.Vector2(0, 1) },
};
/** Set cfStops to these colours, spread evenly over them when they are fewer. */
export const setStops = (colors: readonly string[]) => zoneUniforms.cfStops.value.forEach((c, i) => {
  const k = (i * (colors.length - 1)) / (STOPS - 1), a = Math.floor(k);
  c.set(colors[a]).lerp(new THREE.Color(colors[Math.min(a + 1, colors.length - 1)]), k - a);
});

const DECL = `
uniform float cfZone;
uniform sampler2D cfZoneMap; // sRGB, premultiplied by the zone's strength on the ground
uniform vec4 cfZoneRect;
uniform vec3 cfStops[${STOPS}];
uniform vec2 cfStep;`;
const BODY = `
if (cfZone > 0.5) {
  vec2 zoneUv = (vLifeW.xz - cfZoneRect.xy) / cfZoneRect.zw;
  vec2 o = 0.75 / vec2(textureSize(cfZoneMap, 0)); // four reads round off the grid's stairs close up
  vec4 zone = zoneUv == clamp(zoneUv, 0.0, 1.0) ? 0.25 * (texture2D(cfZoneMap, zoneUv + o) + texture2D(cfZoneMap, zoneUv - o)
    + texture2D(cfZoneMap, zoneUv + vec2(o.x, -o.y)) + texture2D(cfZoneMap, zoneUv - vec2(o.x, -o.y))) : vec4(0.0);
  vec3 zoneC = pow(zone.rgb / max(zone.a, 0.01), vec3(2.2));
  #ifdef GROUND
    if (cfZone > 1.5 && cfZone < 2.5) {
      float k = clamp((vLifeW.y - cfStep.x) / cfStep.y, 0.0, ${STOPS - 1}.0);
      int i = int(min(k, ${STOPS - 2}.0));
      vec2 line = abs(fract(vLifeW.y / vec2(1.0, 5.0) - 0.5) - 0.5) / max(fwidth(vLifeW.y) / vec2(1.0, 5.0), 1e-5); // contours each 1 m, bolder each 5
      float ink = max(0.25 * (1.0 - smoothstep(0.4, 1.2, line.x)), 0.5 * (1.0 - smoothstep(0.9, 1.9, line.y)));
      outgoingLight = mix(outgoingLight, mix(cfStops[i], cfStops[i + 1], k - float(i)) * (1.0 - ink), 0.85);
    } else if (cfZone > 3.5) {
      float k = zone.r * ${STOPS - 1}.0;
      int i = int(min(k, ${STOPS - 2}.0));
      float seen = clamp(2.0 * dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), 0.0, 1.0); // paths and lawns show through as a little lighter or darker, not as shade
      outgoingLight = mix(outgoingLight, mix(cfStops[i], cfStops[i + 1], k - float(i)) * mix(0.78, 1.1, seen), zone.a);
    } else outgoingLight = mix(outgoingLight, zoneC, zone.a);
  #else
    // flat colour, shaded by which way the face looks: the same by day, by night and under snow
    vec3 zoneN = inverseTransformDirection(normal, viewMatrix);
    float shade = 0.62 + 0.38 * max(zoneN.y, 0.0) + 0.12 * zoneN.x;
    if (cfZone > 1.5) zoneC = vec3(0.62), zone.a = 1.0;
    if (zone.a > 0.0) outgoingLight = mix(outgoingLight, zoneC * shade, 0.85);
  #endif
}
#include <opaque_fragment>`;

function edit(m: THREE.Material) {
  patch(m, "zones", (s) => {
    world(s);
    fragDecl(s, DECL);
    Object.assign(s.uniforms, zoneUniforms);
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", BODY);
  });
}

const done = new WeakSet<THREE.Material>();
/** Give a building exterior's material the map modes' colours, once (exterior.ts, as it packs the models). */
export const zoned = (m: THREE.Material) => void (done.has(m) || (done.add(m), edit(m)));
onSurface((m) => m.defines?.GROUND !== undefined && edit(m));
