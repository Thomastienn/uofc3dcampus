// A steady picture on High (temporal anti-aliasing): the camera is shifted by under a pixel each frame (post.ts), and each new picture is
// blended into the ones before it, moved to where the camera now sees them. So leaves, joints and shadow edges get smooth without
// MSAA, and the scene can be drawn with fewer pixels than the screen has. Old colours are held to the range of the new pixels
// round them, or what moves by itself (cars, leaves in the wind) would leave a trail.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Off: High as before, with 4x MSAA and a running mean only once nothing moves (post.ts refine()). */
export const STEADY = true;
/** Frames with nothing new after which the picture gets no better: every shift once. With half as many shifts, each twice, lines thinner than a pixel were dashed. */
export const SETTLED = 32;
/** Frames that count, at rest and where the picture goes by slowly and fast. */
const REST = 28, SLOW = 20, MOVING = 6;
/** Standard deviations of the new pixels round it that an old colour may be off: fast, slowly and at rest. */
const LOOSE = 1.25, LOOSE_SLOW = 4, LOOSE_REST = 9;
/** Scene pixels a frame: under the first all counts as slow, over the second as fast. In a slow turn a window bar thinner than a pixel is in some of the
 *  new pictures only: held to each as in a fast one, it blinked. */
const SPEED = [0.3, 4];
const SLACK = 0.02;
/** Frames that count, under which a pixel was a car's: any other counts about a whole one from its first. */
const GONE = 0.75;
/** Scene pixels drawn at most, and the least share of the screen's width and height: a screen of pixel ratio 2 has up to 6 million. With half as
 *  many, a 2560 x 1440 screen was drawn at half its width and height and looked out of focus in motion. */
const PIXELS = 2.1e6, LEAST = 0.5;

/** Share of the screen's width and height the scene is drawn at. */
export const shareOf = (w: number, h: number) => Math.min(1, Math.max(LEAST, Math.sqrt(PIXELS / (w * h))));

const halton = (i: number, base: number) => {
  let r = 0;
  for (let f = 1 / base; i > 0; i = Math.floor(i / base), f /= base) r += f * (i % base);
  return r;
};
/** Shifts in pixels of the scene's picture, evenly over one pixel in any run of them. */
export const SHIFTS = Array.from({ length: SETTLED }, (_, i) => new THREE.Vector2(halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5));

const fragmentShader = `
uniform sampler2D map, depth, still, rest, ao, past; // still: depth of only what never moves; rest: of that and what sways
uniform mat4 back; // from this camera's clip space to the last one's
uniform vec2 shift;
uniform float shade;
uniform bool moved, fresh, quiet; // quiet: nothing new but what moves by itself
varying vec2 vUv;
vec3 toY(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), 0.5 * (c.r - c.b), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 fromY(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
/** A corner is lit by what its own walls send back too, so white snow in it stays light where tar does not: the fit of Jimenez et al.
 *  (Practical Realtime Strategies for Accurate Indirect Occlusion, 2016), with the drawn brightness, as light, for the albedo. */
float bounced(float ao, float l) { l *= l; return max(ao, ((ao * (2.0404 * l - 0.3324) + 0.6417 - 4.7951 * l) * ao + 2.7552 * l + 0.6903) * ao); }
/** past between its pixels, sharper than bilinear, which would blur a little more each frame (Catmull-Rom in 5 reads). */
vec3 pastAt(vec2 uv, vec2 size) {
  vec2 p = uv * size, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, t0 = (c - 1.0) / size, t3 = (c + 2.0) / size, t12 = (c + w2 / w12) / size;
  vec4 s = vec4(textureLod(past, vec2(t12.x, t0.y), 0.0).rgb, 1.0) * (w12.x * w0.y)
    + vec4(textureLod(past, vec2(t0.x, t12.y), 0.0).rgb, 1.0) * (w0.x * w12.y)
    + vec4(textureLod(past, t12, 0.0).rgb, 1.0) * (w12.x * w12.y)
    + vec4(textureLod(past, vec2(t3.x, t12.y), 0.0).rgb, 1.0) * (w3.x * w12.y)
    + vec4(textureLod(past, vec2(t12.x, t3.y), 0.0).rgb, 1.0) * (w12.x * w3.y);
  return max(s.rgb / s.a, 0.0);
}
void main() {
  vec2 inSize = vec2(textureSize(map, 0)), size = vec2(textureSize(past, 0));
  vec2 at = vUv * inSize - shift; // this pixel in the new picture
  ivec2 mid = ivec2(floor(at)), last = ivec2(inSize) - 1;
  float near = 0.0, far = 1.0; // reversed depth: the nearest is the largest
  bool alive = !quiet, passing = false, solid = true; // leaves or a car may show here; a car, a bird; neither
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 q = clamp(mid + ivec2(x, y), ivec2(0), last);
    float z = texelFetch(depth, q, 0).r;
    near = max(near, z); far = min(far, z);
    if (z != texelFetch(still, q, 0).r) alive = true, solid = false, passing = passing || z != texelFetch(rest, q, 0).r;
  }

  vec2 from = vUv;
  float slow = 1.0, sure = 0.0; // sure: what was here is here
  if (moved) {
    vec4 p = back * vec4(vUv * 2.0 - 1.0, near, 1.0);
    from = p.xy / p.w * 0.5 + 0.5;
    float speed = length((from - vUv) * inSize);
    slow = 1.0 - smoothstep(${SPEED[0].toFixed(1)}, ${SPEED[1].toFixed(1)}, speed);
    // ribs about a pixel apart are all dark in one new picture and all light in the next, so their wall blinked as one: no range of new colours
    // holds both. What comes out from behind something has that beside it for its first frame, at under a pixel a frame; away from such a step in depth the old colour holds
    if (solid && far > 0.0 && near - far < 0.03 * near) sure = 1.0 - smoothstep(0.7, 1.6, speed);
  }
  float n = fresh || from != clamp(from, 0.0, 1.0) ? 0.0 : texelFetch(past, ivec2(from * size), 0).a; // below 0: something alive was here
  bool known = n > 0.0;
  n = abs(n);
  // not where a car, its shade or its light just was (kept below at under ${GONE}), nor beside it, as far as pastAt reads: that would stay behind it as a smear
  if (sure > 0.0) for (int k = 0; k < 4; k++) sure *= step(${GONE}, abs(texelFetch(past, clamp(ivec2(from * size) + ivec2(k < 2 ? -2 : 2, k % 2 == 0 ? -2 : 2), ivec2(0), ivec2(size) - 1), 0).a));
  sure *= step(${GONE}, n);

  // how far a new pixel reaches: over its own size at first, then over the screen's finer one. What passes has next to no old pictures to be smooth by: its neighbours instead
  float reach = passing ? 1.7 : 4.0 * mix(1.0, size.y * size.y / (inSize.y * inSize.y), min(n / 16.0, 1.0));
  vec3 lo = vec3(9.0), hi = vec3(-9.0), sum = vec3(0.0), mean = vec3(0.0), sq = vec3(0.0);
  float w = 0.0, clear = 1.0; // clear: less where there is rain or headlight, which has no depth (over.ts)
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 q = mid + ivec2(x, y);
    vec4 rgba = texelFetch(map, clamp(q, ivec2(0), last), 0);
    vec3 c = toY(rgba.rgb);
    clear = min(clear, rgba.a);
    vec2 d = vec2(q) + 0.5 - at;
    float k = exp(-reach * dot(d, d));
    sum += c * k; w += k;
    lo = min(lo, c); hi = max(hi, c);
    mean += c; sq += c * c;
  }
  alive = alive || clear < 0.999;
  vec3 now = sum / w;
  w /= 0.785; // what a whole pixel adds up to
  vec4 occ = texture2D(ao, vUv);
  float dark = bounced(mix(1.0, occ.r, shade), now.x) * mix(1.0, occ.g, smoothstep(0.08, 0.3, now.x)); // sunTrace.ts: what is dark already is in some shadow
  if (n > 0.0) {
    mean /= 9.0;
    vec3 dev = sqrt(max(sq / 9.0 - mean * mean, 0.0)) * (moved ? mix(${LOOSE.toFixed(2)}, ${LOOSE_SLOW.toFixed(2)}, slow) : ${LOOSE_REST.toFixed(2)}) + 0.004;
    float wide = moved ? slow : 0.0;
    lo = mix(max(lo, mean - dev), mean - dev, wide) * dark; hi = mix(min(hi, mean + dev), mean + dev, wide) * dark;
    vec3 a = min(lo, hi), b = max(lo, hi);
    vec3 old = toY(moved ? pastAt(from, size) : texelFetch(past, ivec2(gl_FragCoord.xy), 0).rgb);
    // a wire thinner than a pixel is missed by some of the new pictures. Where nothing can have moved, it is still there
    vec3 held = known && !alive ? old : mix(clamp(old, a, b), old, clear < 0.999 ? 0.0 : sure);
    n *= 1.0 - 0.7 * min(1.0, max(0.0, distance(old, held) - ${SLACK.toFixed(3)}) * 6.0); // it is something else now: start over sooner
    if (passing) n = min(n, 0.6); // it covers this pixel for a few frames only, and must show; more, and a car's roof had the rings of where it was
    if (clear < 0.999) n = min(n, 0.3 + ${REST}.0 * pow(clear, 16.0)); // a drop for one
    n = min(n, moved ? mix(${MOVING}.0, ${SLOW}.0, slow) : ${REST}.0);
    now = (held * n + now * dark * w) / (n + w);
  } else now *= dark;
  if (moved && (passing || (clear < 0.999 && clear > 0.99))) n = 0.0, w = min(w, 0.6); // over 0.99: shade or light, not a faint drop
  gl_FragColor = vec4(fromY(now), min(n + w, ${REST}.0) * (alive ? -1.0 : 1.0));
}`;

export function steady(renderer: THREE.WebGLRenderer) {
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  let now = target(), past = target(), fresh = true, frame = 0;
  const u = {
    map: { value: null as THREE.Texture | null }, depth: { value: null as THREE.Texture | null }, still: { value: null as THREE.Texture | null }, rest: { value: null as THREE.Texture | null }, ao: { value: null as THREE.Texture | null }, past: { value: null as THREE.Texture | null },
    back: { value: new THREE.Matrix4() }, shift: { value: SHIFTS[0] }, shade: { value: 0 }, moved: { value: false }, quiet: { value: false }, fresh: { value: true },
  };
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: u, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  }));
  const view = new THREE.Matrix4(), last = new THREE.Matrix4(), size = new THREE.Vector2();
  return {
    /** The next picture's shift. */
    next: () => SHIFTS[(frame = (frame + 1) % SHIFTS.length)],
    /** Blend shot, drawn with shift by the camera (itself not shifted), into the ones before it, under ao by shade. still: its depth
     *  without what moves, rest: without what moves about; news: more may have changed since the last one than that. Returns the result. */
    add(shot: THREE.WebGLRenderTarget, still: THREE.Texture, rest: THREE.Texture, shift: THREE.Vector2, camera: THREE.Camera, ao: THREE.Texture, shade: number, news: boolean) {
      renderer.getDrawingBufferSize(size);
      if (now.width !== size.x || now.height !== size.y) {
        for (const t of [now, past]) t.setSize(size.x, size.y);
        fresh = true;
      }
      [now, past] = [past, now];
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      u.moved.value = !fresh && view.elements.some((v, i) => Math.abs(v - last.elements[i]) > 1e-6);
      u.quiet.value = !news && !u.moved.value;
      u.back.value.copy(view).invert().premultiply(last);
      last.copy(view);
      u.map.value = shot.texture;
      u.depth.value = shot.depthTexture;
      u.still.value = still;
      u.rest.value = rest;
      u.ao.value = ao;
      u.past.value = past.texture;
      u.shift.value = shift;
      u.shade.value = shade;
      u.fresh.value = fresh;
      fresh = false;
      renderer.setRenderTarget(now);
      quad.render(renderer);
      return now.texture;
    },
    /** Forget the pictures so far: others were on screen since. free: their memory too. */
    reset(free: boolean) {
      fresh = true;
      if (free) for (const t of [now, past]) t.setSize(1, 1);
    },
  };
}
