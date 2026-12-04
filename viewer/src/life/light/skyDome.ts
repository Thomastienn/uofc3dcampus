// High's sky: the cloudy sky (sky.ts cloudySky) round the camera, tinted by the time of day: as is by day, a warm glow low
// toward the sun and warm-lit clouds at golden hour, navy with dim clouds and stars at night. Drawn first, without depth.
import * as THREE from "three";

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position.z = 0.5 * gl_Position.w; // inside the clip range for standard and reversed depth alike; depth is off
}`;

const fragmentShader = /* glsl */ `
#include <common>
uniform sampler2D sky;
uniform vec3 tintH, tintTop, glow, sunDir;
uniform float stars;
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
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The dome and its uniforms; one = white tints, black glow and no stars, which draws the sky as is. */
export function skyDome(sky: THREE.Texture) {
  const u = {
    sky: { value: sky },
    tintH: { value: new THREE.Color(1, 1, 1) },
    tintTop: { value: new THREE.Color(1, 1, 1) },
    glow: { value: new THREE.Color(0, 0, 0) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    stars: { value: 0 },
  };
  // not tone mapped, as three leaves the sRGB background
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1e9; // before the land (-1) and everything else
  return { mesh, u };
}
