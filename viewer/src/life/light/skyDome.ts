// The sky on every level but very low: the clear sky (sky.ts) and real clouds (lighting/clouds.ts) round the camera, tinted by the time
// of day: as is by day, a warm glow low toward the sun and warm-lit clouds at golden hour, navy with dim clouds at night, under the real stars (../nightsky/stars.ts). Drawn first, without depth.
// Low on it, the Rockies and downtown (horizon.ts), hazed and lit the same way, darker than the sky at night.
import * as THREE from "three";
import { CLOUD_GLSL, cloudU } from "../../lighting/clouds";
import { u as grade } from "./grade";
import { painted, paintHorizon, STRIP } from "./horizon";

/** data/horizon.png's window (scripts/fetch_horizon.py, update both together): bearings b0..b1, elevations e0..e1 degrees. */
export const ROCKIES = { b0: 195, b1: 305, e0: -0.5, e1: 2 };
/** m to the Rockies' ridgeline, about (horizon.png's haze: 70-80 km for most of it). */
const ROCKIES_M = 70e3;

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  // place at the far plane so Early-Z skips the 85-95% of pixels covered by opaque ground and buildings
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position.z = 0.0;
  #else
    gl_Position.z = gl_Position.w;
  #endif
}`;

const fragmentShader = /* glsl */ `
#include <common>
uniform sampler2D sky, horizon, rockies;
uniform float painted;
uniform vec3 tintH, tintTop, glow, sunDir, cfAir;
uniform float stars, snowLine, lift;
varying vec3 vDir;
${CLOUD_GLSL}
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
/** A horizon texel (horizon.ts) coloured: rock blue-grey and snow (above the snow line) by tone, hazed with distance, lit like
 *  the horizon, a silhouette at night, warm on the faces away from a low sun's glare (alpenglow on snow); low down it fades
 *  into the sky behind it, so the foothills' foot leaves no seam. */
vec3 land(vec4 h, float e, float toward, vec3 sky) {
  float snow = smoothstep(snowLine, snowLine + 0.04, h.g + 0.12 * (h.r - 0.5));
  vec3 o = mix(mix(vec3(0.10, 0.13, 0.20), vec3(0.30, 0.36, 0.46), h.r), mix(vec3(0.5, 0.56, 0.68), vec3(0.95, 0.96, 0.98), h.r), snow);
  o = mix(o, pow(vec3(0.933, 0.945, 0.957), vec3(2.2)), h.b);
  o = o * tintH * (1.0 - 0.45 * stars) + glow * (1.0 - toward) * (0.08 + 0.3 * snow);
  return mix(o, sky, smoothstep(0.5, -0.1, e));
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = textureLod(sky, equirectUv(d), 0.0).rgb; // lod 0: the sky is always magnified, and mips would seam where u wraps
  // the canvas is the haze colour at the horizon, so tintH turns it into the fog colour there
  vec3 tint = mix(tintH, tintTop, smoothstep(0.0, 0.31, d.y));
  c *= tint;
  float clear = min(1.0, 7.2 * (1.0 - cfAir.r)); // a high sun in a clear sky: its blue is deep from some ten degrees up, or white clouds do not stand out
  c *= mix(vec3(1.0), vec3(0.34, 0.6, 0.95), clear * smoothstep(0.0, 0.22, d.y));
  float toward = max(dot(normalize(d.xz + 1e-6), normalize(sunDir.xz + 1e-6)), 0.0);
  float low = exp(-max(d.y, 0.0) * 9.0);
  c += glow * pow(toward, 4.0) * low * 0.8;
  vec3 city = stars * stars * vec3(0.05, 0.032, 0.015); // the glow over a city of a hundred thousand lamps (cityLights.ts), on the clouds too
  c += city * exp(-max(d.y, 0.0) * 14.0);
  // clouds under the same light, their sunlit sides warm at golden hour
  vec4 cloud = cfClouds(d);
  c = c * (1.0 - cloud.a) + cloud.rgb * (tint + glow * (0.15 + 0.6 * toward * toward) + city * 0.8);
  // from high up the horizon hazes over, as a map's horizon fog does: the fogged land's edge, the sky just over it and (below)
  // the Rockies melt into the haze, so nothing floats over the gap past the map; none below 150 m
  float far = smoothstep(150.0, 500.0, lift);
  c = mix(c, pow(vec3(0.933, 0.945, 0.957), vec3(2.2)) * tintH, far * smoothstep(0.02 + 0.06 * far * (1.0 - 0.7 * clear), 0.0, d.y));
  // the horizon: bearing clockwise from north (world x east, z south) and elevation, in degrees
  vec2 be = vec2(mod(degrees(atan(d.x, -d.z)), 360.0), degrees(asin(clamp(d.y, -1.0, 1.0))));
  // by a high sun the far clouds sink into the same haze as the land's edge, or they are a white bank before the Rockies
  c = mix(c, pow(vec3(0.933, 0.945, 0.957), vec3(2.2)) * tintH, clear * smoothstep(1.6, 0.2, be.y));
  // the land from the map's edge to the Rockies' feet, hazed, white in winter
  vec3 plain = mix(vec3(0.34, 0.43, 0.48), vec3(0.62, 0.68, 0.76), smoothstep(0.65, 0.4, snowLine)) * tintH * (1.0 - 0.45 * stars);
  c = mix(c, plain, 0.8 * smoothstep(60.0, 15.0, lift) * smoothstep(0.75, 0.25, be.y)); // from higher up the map's land ends under it, and it would be a stripe in the sky
  // both are painted for an eye on campus ground. From lift m up the Rockies dip atan(lift / D) lower; downtown, 6 km off, would
  // sink under the map's land plane, which hides most of it even from 60 m, so it fades out instead by 120 m, before it floats
  vec2 rb = be + vec2(0.0, degrees(atan(lift / ${ROCKIES_M.toFixed(1)})));
  vec2 ru = (rb - vec2(${ROCKIES.b0}.0, ${ROCKIES.e0})) / vec2(${ROCKIES.b1 - ROCKIES.b0}.0, ${ROCKIES.e1 - ROCKIES.e0});
  if (ru == clamp(ru, 0.0, 1.0)) {
    vec4 h = textureLod(rockies, ru, 0.0);
    c = mix(c, land(h, rb.y, toward, c), h.a * (1.0 - 0.65 * far)); // a third left from 500 m: pale, far off
  }
  vec2 hu = (be - vec2(${STRIP.b0}.0, ${STRIP.e0}.0)) / vec2(${STRIP.b1 - STRIP.b0}.0, ${STRIP.e1 - STRIP.e0}.0);
  if (hu == clamp(hu, 0.0, 1.0)) {
    vec4 h = textureLod(horizon, hu, 0.0);
    vec3 o = land(h, be.y, toward, c);
    // a few lit windows at night, ~0.1 x 0.05 degree cells
    vec2 w = floor(be / vec2(0.09, 0.05));
    o += stars * step(0.85, hash13(vec3(w, 3.0))) * hash13(vec3(w, 9.0)) * vec3(0.3, 0.22, 0.1);
    c = mix(c, o, h.a * painted * smoothstep(120.0, 50.0, lift));
  }
  c *= mix(pow(cfAir, vec3(2.2)), vec3(1.0), smoothstep(0.0, 5.0, be.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** Downtown's strip (horizon.ts) as a texture. */
function horizonTexture() {
  const t = new THREE.DataTexture(paintHorizon(), STRIP.w, STRIP.h);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** The dome and its uniforms; one = white tints, black glow and no night, which draws the sky as is. */
export function skyDome(sky: THREE.Texture) {
  const u = {
    ...cloudU,
    cfAir: grade.cfAir,
    sky: { value: sky },
    tintH: { value: new THREE.Color(1, 1, 1) },
    tintTop: { value: new THREE.Color(1, 1, 1) },
    glow: { value: new THREE.Color(0, 0, 0) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    /** How dark it is, 0..1. */
    stars: { value: 0 },
    horizon: { value: horizonTexture() },
    painted,
    /** The Rockies (data/horizon.png), empty till it loads. */
    rockies: { value: new THREE.Texture() },
    /** The snow strip's altitude (horizon.ts g) where snow starts: high in summer, low in winter. */
    snowLine: { value: 0.75 },
    /** The camera's height above campus ground, m. */
    lift: { value: 0 },
  };
  // not tone mapped, as three leaves the sRGB background; drawn after opaque at the far plane so Early-Z skips covered pixels
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: THREE.BackSide, depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 100; // after opaque geometry (exteriors, fills, hills, land) so Early-Z rejects covered pixels
  return { mesh, u };
}
