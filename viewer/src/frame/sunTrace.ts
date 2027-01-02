// Two things the sun does that no shadow map shows, read off the depth of High's picture along with the ambient occlusion, at its half
// size, under its denoiser and kept with it while the camera rests:
// - short shadows where things touch the ground and each other, too fine or too far off for the map (Bend Studio's screen-space
//   shadows, https://www.bendstudio.com/blog/inside-bend-screen-space-shadows/): every pixel toward the sun, for something in the way;
// - shafts of light past what stands before a low sun (GPU Gems 3, chapter 13): how much of the way to the sun, on screen, is open sky.
import * as THREE from "three";
import { u as grade } from "../life/light/grade.ts";

/** Reads along a shadow, on every pixel for the first CLOSE and every other past them; how many of the last fade out, how many of the
 *  first make a whole one each. */
const STEPS = 17, CLOSE = 8, FADE = 5, HARD = 3;
/** Shares of the distance: how far before the ray a thing surely blocks it, how much farther none does, and what is a step between two pixels. */
const CLEAR = 0.006, THICK = 0.05, EDGE = 0.02;
const CRISP = 3, TAPS = 16;

const DECL = `uniform highp sampler2D tRest; // the depth of all but what moves about
uniform vec3 sunView, sunUp, sunSpot; // toward the sun and straight up; its place on screen and how strong its shafts are
uniform float sunShade, sunHigh; // how much of the sun its shadows take; the sine of its height
uniform vec2 sunOver; // its light and what the ground sends back up, over the sky's
/** A blade of grass near the eye, z from it: the occlusion's depth leaves it out, and has the ground close behind. It takes no shadow
 *  here: as thick as a wall to the ray, blades made each other dark specks on the lawn. */
bool sunGrass(vec2 at, float d, float z) {
  if (z < -45.0) return false;
  float ground = getDepth(at);
  vec3 over = getViewPosition(at, d) - getViewPosition(at, ground);
  return ground < 0.9995 * d && over.z < 2.5 && abs(dot(over, sunUp)) < 0.3;
}
/** How much darker the sun's shadow makes this pixel: a ray to it, over the picture pixel by pixel. Depth runs straight along it, as reversed depth does on screen. */
float sunBlocked(vec2 at) {
  float d0 = textureLod(tRest, at, 0.0).r;
  // a wall turned from the sun has none to lose, and one it only grazes shows blots; the ground, however low the sun, takes its shadows.
  // Leaves, which the occlusion's depth leaves out, are lit from any side and through
  float lit = 0.6;
  bool level = false;
  vec2 light = vec2(0.6 * sunOver.x, 0.6); // what it gets of the sun and of the sky
  if (getDepth(at) == d0) {
    vec3 n = computeNormalFromDepth(at);
    lit = smoothstep(0.25, 0.55, dot(n, sunView) / max(sunHigh, 0.1));
    float up = 0.5 + 0.5 * dot(n, sunUp);
    level = up > 0.85;
    light = vec2(max(dot(n, sunView), 0.0) * sunOver.x, mix(sunOver.y, 1.0, up * up)); // as life/light/grade.ts lights it: a low sun gives flat ground less than the sky does
  }
  vec3 p = getViewPosition(at, d0);
  if (sunGrass(at, d0, p.z)) return 0.0;
  // on the ground what is lower than this throws none: the edge of one paving on the next is a line there, grass along it a row of specks
  float low = 0.25 * max(1.0, -p.z / 40.0);
  lit *= light.x / max(light.x + light.y, 1e-3);
  lit *= 1.0 - smoothstep(600.0, 1600.0, -p.z); // land seen edge on, far off, would shade itself
  if (lit <= 0.08) return 0.0; // under cloud too: the sun has next to nothing to lose
  vec4 c = cameraProjectionMatrix * vec4(p - sunView * p.z * 0.5, 1.0);
  vec3 way = vec3((c.xy / c.w * 0.5 + 0.5 - at) * resolution, c.z / c.w - d0);
  bool wide = abs(way.x) > abs(way.y);
  way /= max(wide ? abs(way.x) : abs(way.y), 1e-3);
  ivec2 last = ivec2(resolution) - 1, side = wide ? ivec2(0, 1) : ivec2(1, 0);
  float shares = float(textureSize(tRest, 0).x) / resolution.x;
  vec4 off = vec4(1.0); // how far the ray misses what stands by it, in fours: no pixel by itself makes a whole shadow, or edges speckled
  float hard = 1.0;
  for (int i = 1; i <= ${STEPS}; i++) {
    float n = float(max(i, 2 * i - ${CLOSE}));
    vec2 q = at * resolution + way.xy * n;
    if (q != clamp(q, vec2(0.0), resolution)) break;
    // between the two pixels the ray runs, unless one stands before the other: then the nearest
    float across = (wide ? q.y : q.x) - 0.5, part = fract(across);
    ivec2 a = ivec2(floor(q));
    if (wide) a.y = int(floor(across)); else a.x = int(floor(across));
    float da = texelFetch(tRest, ivec2((vec2(clamp(a, ivec2(0), last)) + 0.5) * shares), 0).r, db = texelFetch(tRest, ivec2((vec2(clamp(a + side, ivec2(0), last)) + 0.5) * shares), 0).r;
    float d = abs(da - db) > ${EDGE} * max(da, db) ? (part < 0.5 ? da : db) : mix(da, db, part);
    float over = (d - d0 - way.z * n) / d0 - ${CLEAR};
    if (level && over > -${CLEAR} && dot(getViewPosition(q / resolution, d) - p, sunUp) < low) continue;
    float miss = (over < 0.0 ? -over / ${CLEAR} : over / ${THICK}) + 0.75 * max(0.0, float(i - ${STEPS - FADE}) / ${FADE + 1}.0);
    if (i <= ${HARD}) hard = min(hard, miss);
    else off[i & 3] = min(off[i & 3], miss);
  }
  off = clamp(off * ${CRISP}.0 - ${CRISP - 1}.0, 0.0, 1.0);
  return (1.0 - min(dot(off, vec4(0.25)), clamp(hard * ${CRISP}.0 - ${CRISP - 1}.0, 0.0, 1.0))) * lit;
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
  const uniforms = { tRest: { value: null as THREE.Texture | null }, sunView: { value: new THREE.Vector3() }, sunUp: { value: new THREE.Vector3() }, sunSpot: { value: new THREE.Vector3() }, sunShade: { value: 0 }, sunHigh: { value: 1 }, sunOver: { value: new THREE.Vector2(1, 0.2) } };
  Object.assign(m.uniforms, uniforms);
  // the occlusion skips what it takes for sky, which leaves and bare trunks before the sky are to it: the sun does not
  m.fragmentShader = m.fragmentShader.replace("void main() {", `${DECL}\nvoid main() {
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec2 sun = vec2(1.0);
    if (textureLod(tRest, vUv, 0.0).r > 0.0) {
      if (sunShade > 0.0) sun.x = pow(1.0 - sunShade * sunBlocked(vUv), 0.7); // the share of the light left, as the film curve and the screen show it on grey
      if (sunSpot.z > 0.0) sun.y -= sunShafts(vUv, dither);
    }`).replaceAll("discard;", "gl_FragColor = vec4(1.0, sun, 1.0);").replace("gl_FragColor = FRAGMENT_OUTPUT;", "gl_FragColor = vec4(ao, sun, 1.0);");
  const at = new THREE.Vector3();
  return (rest: THREE.Texture, camera: THREE.Camera, outdoors: boolean) => {
    uniforms.tRest.value = rest;
    uniforms.sunShade.value = outdoors ? grade.cfSunShade.value : 0;
    uniforms.sunOver.value = grade.cfSunOver.value;
    uniforms.sunHigh.value = grade.cfSunFrom.value.y;
    uniforms.sunView.value.copy(grade.cfSunFrom.value).transformDirection(camera.matrixWorldInverse);
    uniforms.sunUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    at.copy(grade.cfSunAt.value).transformDirection(camera.matrixWorldInverse);
    const ahead = -at.z, e = camera.projectionMatrix.elements, x = (at.x * e[0]) / Math.max(ahead, 1e-3), y = (at.y * e[5]) / Math.max(ahead, 1e-3);
    const off = Math.max(Math.abs(x), Math.abs(y)); // 1 at the edge of the screen
    uniforms.sunSpot.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5, outdoors && ahead > 0 ? grade.cfShafts.value * Math.min(1, Math.max(0, 2.2 - off)) : 0);
  };
}
