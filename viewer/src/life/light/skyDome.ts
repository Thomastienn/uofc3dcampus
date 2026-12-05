// High's sky: the cloudy sky (sky.ts cloudySky) round the camera, tinted by the time of day: as is by day, a warm glow low
// toward the sun and warm-lit clouds at golden hour, navy with dim clouds and stars at night. Drawn first, without depth.
// Low on it, the Rockies and downtown (horizon.ts), hazed and lit the same way, darker than the sky at night.
import * as THREE from "three";
import { paintHorizon, STRIP, type Ranges } from "./horizon";

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position.z = 0.5 * gl_Position.w; // inside the clip range for standard and reversed depth alike; depth is off
}`;

const fragmentShader = /* glsl */ `
#include <common>
uniform sampler2D sky, horizon;
uniform vec3 tintH, tintTop, glow, sunDir;
uniform float stars, snowLine;
varying vec3 vDir;
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir);
  vec3 c = textureLod(sky, equirectUv(d), 0.0).rgb; // lod 0: the sky is always magnified, and mips would seam where u wraps
  // cloud cover: how much redder (whiter) the canvas is than its clear gradient here (cloudySky's stops)
  float t = asin(clamp(d.y, 0.0, 1.0)) / PI_HALF;
  vec3 g = t < 0.2 ? mix(vec3(0.933, 0.945, 0.957), vec3(0.725, 0.827, 0.925), t / 0.2)
                   : mix(vec3(0.725, 0.827, 0.925), vec3(0.639, 0.769, 0.902), (t - 0.2) / 0.8);
  g = pow(g, vec3(2.2));
  float cloud = clamp((c.r - g.r) / max(1.0 - g.r, 0.15) * 1.5, 0.0, 1.0);
  // the canvas is the haze colour at the horizon, so tintH turns it into the fog colour there
  c *= mix(tintH, tintTop, smoothstep(0.0, 0.31, d.y));
  float toward = max(dot(normalize(d.xz + 1e-6), normalize(sunDir.xz + 1e-6)), 0.0);
  float low = exp(-max(d.y, 0.0) * 9.0);
  c += glow * (pow(toward, 4.0) * low * 0.8 + cloud * (0.2 + 0.8 * toward * toward) * 0.5);
  // stars: one in ~400 cells of a 0.2 degree grid, a soft dot round its centre, none behind clouds or in the horizon haze
  vec3 p = d * 300.0, cell = floor(p);
  float star = step(0.9975, hash13(cell)) * smoothstep(0.3, 0.05, length(p - cell - 0.5)) * (0.35 + 0.65 * hash13(cell + 17.0));
  c += stars * star * (1.0 - cloud) * smoothstep(0.08, 0.3, d.y) * vec3(0.85, 0.9, 1.0);
  // the horizon strip: bearing clockwise from north (world x east, z south) and elevation, in degrees
  vec2 be = vec2(mod(degrees(atan(d.x, -d.z)), 360.0), degrees(asin(clamp(d.y, -1.0, 1.0))));
  vec2 hu = (be - vec2(${STRIP.b0}.0, ${STRIP.e0}.0)) / vec2(${STRIP.b1 - STRIP.b0}.0, ${STRIP.e1 - STRIP.e0}.0);
  if (hu == clamp(hu, 0.0, 1.0)) {
    vec4 h = textureLod(horizon, hu, 0.0);
    // snow above the snow line, more in the lit gullies' streaks; rock blue-grey by tone
    float snow = smoothstep(snowLine, snowLine + 0.04, h.g + 0.12 * (h.r - 0.5));
    vec3 o = mix(mix(vec3(0.11, 0.13, 0.17), vec3(0.33, 0.36, 0.42), h.r), vec3(0.95, 0.96, 0.98), snow);
    // aerial perspective: toward the horizon haze with distance, and more so low down
    vec3 haze = pow(vec3(0.933, 0.945, 0.957), vec3(2.2));
    o = mix(o, haze, clamp(h.b + (1.0 - h.b) * smoothstep(0.4, -0.2, be.y), 0.0, 1.0));
    o *= tintH * (1.0 - 0.45 * stars); // lit like the horizon; silhouettes at night
    o += glow * (1.0 - toward) * (0.08 + 0.3 * snow); // low sun on the faces turned to it, alpenglow on snow
    // a few lit windows downtown at night, ~0.1 x 0.05 degree cells
    vec2 w = floor(be / vec2(0.09, 0.05));
    float lit = step(0.6, hash13(vec3(w, 3.0))) * step(be.x, 160.0) * step(h.g, 0.0);
    o += stars * lit * hash13(vec3(w, 9.0)) * vec3(0.35, 0.25, 0.12);
    c = mix(c, o, h.a);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The horizon strip (horizon.ts) as a texture: downtown, and the Rockies once data/horizon.json is in. */
export function horizonTexture(ranges: Ranges | null) {
  const t = new THREE.DataTexture(paintHorizon(ranges), STRIP.w, STRIP.h);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** The dome and its uniforms; one = white tints, black glow and no stars, which draws the sky as is. */
export function skyDome(sky: THREE.Texture) {
  const u = {
    sky: { value: sky },
    tintH: { value: new THREE.Color(1, 1, 1) },
    tintTop: { value: new THREE.Color(1, 1, 1) },
    glow: { value: new THREE.Color(0, 0, 0) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    stars: { value: 0 },
    horizon: { value: horizonTexture(null) },
    /** The snow strip's altitude (horizon.ts g) where snow starts: high in summer, low in winter. */
    snowLine: { value: 0.75 },
  };
  // not tone mapped, as three leaves the sRGB background
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1e9; // before the land (-1) and everything else
  return { mesh, u };
}
