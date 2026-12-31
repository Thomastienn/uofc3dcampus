// Two things the sun does that no shadow map shows, read off the depth of High's picture along with the ambient occlusion, at its half
// size, under its denoiser and kept with it while the camera rests:
// - short shadows where things touch the ground and each other, too fine or too far off for the map (screen-space contact shadows,
//   https://bendstudio.com/blog/inside-bend-screen-space-shadows): a few steps from each pixel toward the sun, until something is in the way;
// - shafts of light past what stands before a low sun (GPU Gems 3, chapter 13): how much of the way to the sun, on screen, is open sky.
import * as THREE from "three";
import { u as grade } from "../life/light/grade.ts";

const STEPS = 10, TAPS = 16;
/** The steps reach this share of the distance, m within these. */
const REACH = 0.035, LEAST = 0.5, MOST = 22;

const DECL = `uniform highp sampler2D tRest; // the depth of all but what moves about
uniform vec3 sunView, sunSpot; // toward the sun; its place on screen and how strong its shafts are
uniform float sunShade;
float sunBlocked(vec2 at, float jitter) {
  vec3 p = getViewPosition(at, textureLod(tRest, at, 0.0).r);
  // a wall turned from the sun has none to lose. Leaves, which the occlusion's depth leaves out, are lit from any side
  float lit = getDepth(at) == textureLod(tRest, at, 0.0).r ? smoothstep(0.05, 0.3, dot(computeNormalFromDepth(at), sunView)) : 1.0;
  if (lit <= 0.0) return 0.0;
  float far = -p.z, reach = clamp(${REACH} * far, ${LEAST}, ${MOST}.0), blocked = 0.0;
  for (int i = 0; i < ${STEPS}; i++) {
    float t = (float(i) + jitter) / ${STEPS}.0;
    vec3 q = p + sunView * reach * t * t;
    vec4 c = cameraProjectionMatrix * vec4(q, 1.0);
    vec2 uv = c.xy / c.w * 0.5 + 0.5;
    if (uv != clamp(uv, 0.0, 1.0)) break;
    float over = getViewPosition(uv, textureLod(tRest, uv, 0.0).r).z - q.z; // m the scene stands before the ray
    if (over > 0.0025 * far + 0.02 && over < 0.4 * reach + 0.3) blocked = max(blocked, 1.0 - 0.6 * t);
  }
  return blocked * lit;
}
float sunShafts(vec2 at, float jitter) {
  float open = 0.0, far = -getViewPosition(at, textureLod(tRest, at, 0.0).r).z;
  vec2 to = sunSpot.xy - at, spot = sunSpot.xy + vec2(-to.y, to.x) * 0.45 * (fract(jitter * 7.31) - 0.5); // toward all of a wide sun, or a roof's edge drew a line
  for (int i = 0; i < ${TAPS}; i++) {
    vec2 uv = mix(at, spot, (float(i) + jitter) / ${TAPS}.0);
    if (uv == clamp(uv, 0.0, 1.0) && textureLod(tRest, uv, 0.0).r == 0.0) open += 1.0; // reversed depth: 0 is the sky
  }
  return open / ${TAPS}.0 * sunSpot.z * exp(-2.2 * length(to)) * (1.0 - exp(-far / 120.0)); // little air stands before what is near
}`;

/** Has the occlusion material write the sun's shadow in green and one less its shafts in blue. Returns what to call before it draws. */
export function sunTrace(m: THREE.ShaderMaterial) {
  const uniforms = { tRest: { value: null as THREE.Texture | null }, sunView: { value: new THREE.Vector3() }, sunSpot: { value: new THREE.Vector3() }, sunShade: { value: 0 } };
  Object.assign(m.uniforms, uniforms);
  // the occlusion skips what it takes for sky, which leaves and bare trunks before the sky are to it: the sun does not
  m.fragmentShader = m.fragmentShader.replace("void main() {", `${DECL}\nvoid main() {
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec2 sun = vec2(1.0);
    if (textureLod(tRest, vUv, 0.0).r > 0.0) {
      if (sunShade > 0.0) sun.x -= sunShade * sunBlocked(vUv, dither);
      if (sunSpot.z > 0.0) sun.y -= sunShafts(vUv, dither);
    }`).replaceAll("discard;", "gl_FragColor = vec4(1.0, sun, 1.0);").replace("gl_FragColor = FRAGMENT_OUTPUT;", "gl_FragColor = vec4(ao, sun, 1.0);");
  const at = new THREE.Vector3();
  return (rest: THREE.Texture, camera: THREE.Camera, outdoors: boolean) => {
    uniforms.tRest.value = rest;
    uniforms.sunShade.value = outdoors ? grade.cfSunShade.value : 0;
    uniforms.sunView.value.copy(grade.cfSunFrom.value).transformDirection(camera.matrixWorldInverse);
    at.copy(grade.cfSunAt.value).transformDirection(camera.matrixWorldInverse);
    const ahead = -at.z, e = camera.projectionMatrix.elements, x = (at.x * e[0]) / Math.max(ahead, 1e-3), y = (at.y * e[5]) / Math.max(ahead, 1e-3);
    const off = Math.max(Math.abs(x), Math.abs(y)); // 1 at the edge of the screen
    uniforms.sunSpot.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5, outdoors && ahead > 0 ? grade.cfShafts.value * Math.min(1, Math.max(0, 2.2 - off)) : 0);
  };
}
