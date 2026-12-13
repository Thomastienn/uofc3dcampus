// Screen passes: contact shading, temporal anti-aliasing (keeps adding samples while the camera rests), bloom, Blender's AgX look.
import * as THREE from "three";

const H = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; in vec2 vT; out vec4 o; uniform vec2 uPx; uniform float uFrame;
#define PI 3.14159265
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
`;
const VS = `precision highp float; in vec3 position; out vec2 vT; void main() { vT = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0, 1); }`;

const AO = H + /* glsl */ `
uniform sampler2D tDepth; uniform vec2 uZ, uTan, uOff; // uZ: view z = -y / (depth + x); uTan: half field of view; uOff: the view's middle off the lens axis
vec3 vp(vec2 t) { float z = uZ.y / (textureLod(tDepth, t, 0.).r + uZ.x); return vec3((t * 2. - 1. + uOff) * uTan * z, -z); }
void main() {
  if (textureLod(tDepth, vT, 0.).r == 0.) { o = vec4(1); return; }
  vec3 P = vp(vT), l = P - vp(vT - vec2(uPx.x, 0)), r = vp(vT + vec2(uPx.x, 0)) - P, b = P - vp(vT - vec2(0, uPx.y)), u = vp(vT + vec2(0, uPx.y)) - P;
  vec3 N = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(u.z) ? b : u)), V = normalize(-P);
  float n = fract(ign(gl_FragCoord.xy) + uFrame * .61803399), m = fract(ign(gl_FragCoord.yx + 31.) + uFrame * .7548777), vis = 0.;
  float rad = clamp(5. + P.z * -.004, 5., 14.), px = min(rad / (-P.z * uTan.y * 2.) / uPx.y, 110.); if (px < 1.5) { o = vec4(1); return; }
  for (int s = 0; s < 2; s++) {
    float a = (float(s) + n) * PI / 2.; vec2 d = vec2(cos(a), sin(a)); vec3 D = vec3(d, 0), T = D - V * dot(D, V), X = normalize(cross(T, V)), pn = N - X * dot(N, X); float ln = length(pn);
    float g = sign(dot(T, pn)) * acos(clamp(dot(pn, V) / max(ln, 1e-4), -1., 1.)), h[2]; h[0] = cos(g - PI * .5); h[1] = cos(g + PI * .5);
    for (int k = 0; k < 2; k++) { float e = k == 0 ? -1. : 1., lo = cos(g + e * PI * .5), c = lo;
      for (int i = 0; i < 5; i++) { float q = (float(i) + m) / 5.; q = q * q * px + 1.; vec3 w = vp(vT + d * e * q * uPx) - P; float L = length(w), f = clamp(1. - L * L / (rad * rad), 0., 1.); c = max(c, mix(lo, dot(w / L, V), f)); }
      h[k] = c; }
    float h0 = g + clamp(-acos(h[0]) - g, -PI * .5, PI * .5), h1 = g + clamp(acos(h[1]) - g, -PI * .5, PI * .5);
    vis += ln * .25 * (cos(g) * 2. + 2. * h0 * sin(g) - cos(2. * h0 - g) + 2. * h1 * sin(g) - cos(2. * h1 - g)) * .5;
  }
  o = vec4(clamp(vis, 0., 1.));
}`;

const MERGE = H + /* glsl */ `
uniform sampler2D tColor, tAo, tDepth;
// the app's map modes (viewer/src/campus/modes/zoneShader.ts), same names and formula: its ground and buildings in zone or height colours
uniform float cfZone; uniform sampler2D cfZoneMap; uniform vec4 cfZoneRect; uniform vec3 cfStops[6]; uniform vec2 cfStep; uniform mat4 uInv, uToApp;
vec3 zones(vec3 c, bool ground) {
  vec4 q = uInv * vec4(vT * 2. - 1., textureLod(tDepth, vT, 0.).r, 1); vec3 P = (uToApp * vec4(q.xyz / q.w, 1)).xyz;
  vec2 uv = (P.xz - cfZoneRect.xy) / cfZoneRect.zw, e = .75 / vec2(textureSize(cfZoneMap, 0));
  vec4 z = uv == clamp(uv, 0., 1.) ? .25 * (textureLod(cfZoneMap, uv + e, 0.) + textureLod(cfZoneMap, uv - e, 0.) + textureLod(cfZoneMap, uv + vec2(e.x, -e.y), 0.) + textureLod(cfZoneMap, uv - vec2(e.x, -e.y), 0.)) : vec4(0);
  vec3 paint = pow(z.rgb / max(z.a, .01), vec3(2.2)); paint = max(mix(vec3(lum(paint)), paint, 1.35), 0.) * .85; // the film look pales strong colours, the legend's are not
  vec3 N = normalize(cross(dFdx(P), dFdy(P)));
  if (!ground) { if (cfZone > 1.5) paint = vec3(.62), z.a = 1.; return z.a > 0. ? mix(c, paint * (.62 + .38 * max(N.y, 0.) + .12 * N.x), .85) : c; }
  if (cfZone < 1.5 || cfZone > 2.5) return mix(c, paint, z.a);
  float k = clamp((P.y - cfStep.x) / cfStep.y, 0., 5.); int i = int(min(k, 4.));
  vec2 line = abs(fract(P.y / vec2(1., 5.) - .5) - .5) / max(fwidth(P.y) / vec2(1., 5.), 1e-5); // contours each 1 m, bolder each 5
  return mix(c, mix(cfStops[i], cfStops[i + 1], k - float(i)) * (1. - max(.25 * (1. - smoothstep(.4, 1.2, line.x)), .5 * (1. - smoothstep(.9, 1.9, line.y)))), .85);
}
void main() {
  vec4 c = textureLod(tColor, vT, 0.); if (!(c.r + c.g + c.b < 1e9)) c = vec4(0); float a = 0.; for (int i = 0; i < 4; i++) a += textureLod(tAo, vT + (vec2(i & 1, i >> 1) * 2. - 1.) * uPx * .5, 0.).r * .25;
  float kind = c.a >= 4. ? 4. : c.a >= 2. ? 2. : 0.; o = vec4(min(c.rgb, 60.) * mix(1., pow(a, 1.25), c.a - kind), 1); // 2 the ground, 4 a campus building
  if (cfZone > .5 && kind > 0.) { vec3 z = zones(o.rgb, kind == 2.); if (z.r + z.g + z.b < 1e9) o.rgb = z; } // not a number where the slope is taken across the sky's edge: one such pixel would blacken the picture through the glow
}`;

const TAA = H + /* glsl */ `
uniform sampler2D tNew, tOld, tDepth; uniform mat4 uBack; uniform float uStill; uniform vec2 uJit;
vec3 enc(vec3 c) { c = c / (1. + lum(c)); return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0, -.5)), dot(c, vec3(-.25, .5, -.25))); }
vec3 dec(vec3 c) { c = vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); return max(c, 0.) / max(1. - lum(c), 1e-3); }
vec3 old(vec2 t) { // Catmull-Rom, five taps
  vec2 s = 1. / uPx, p = t * s, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2; vec2 a = (c - 1.) * uPx, b = (c + w2 / w) * uPx, d = (c + 2.) * uPx;
  vec4 r = vec4(textureLod(tOld, vec2(b.x, a.y), 0.).rgb, 1) * (w.x * w0.y) + vec4(textureLod(tOld, vec2(a.x, b.y), 0.).rgb, 1) * (w0.x * w.y) + vec4(textureLod(tOld, b, 0.).rgb, 1) * (w.x * w.y) + vec4(textureLod(tOld, vec2(d.x, b.y), 0.).rgb, 1) * (w3.x * w.y) + vec4(textureLod(tOld, vec2(b.x, d.y), 0.).rgb, 1) * (w.x * w3.y);
  return max(r.rgb / r.a, 0.);
}
void main() {
  vec3 cur = textureLod(tNew, vT, 0.).rgb;
  if (uStill > 0.) { o = vec4(mix(textureLod(tOld, vT, 0.).rgb, cur, uStill), 1); return; }
  float z = 0.; vec2 q = vec2(0); vec3 m1 = vec3(0), m2 = vec3(0), k;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 e = vec2(x, y) * uPx; float d = textureLod(tDepth, vT + e, 0.).r; if (d > z) { z = d; q = e; } k = enc(textureLod(tNew, vT + e, 0.).rgb); m1 += k; m2 += k * k; }
  vec4 p = uBack * vec4((vT + q) * 2. - 1. - uJit, z, 1); vec2 t = p.xy / p.w * .5 + .5 - q; // clip space of the last frame
  if (any(lessThan(t, vec2(0))) || any(greaterThan(t, vec2(1))) || p.w < 0.) { o = vec4(cur, 1); return; }
  m1 /= 9.; m2 = sqrt(max(m2 / 9. - m1 * m1, 0.)) * 1.2; vec3 h = enc(old(t)), v = h - m1, a = abs(v / max(m2, 1e-5)); float f = max(a.x, max(a.y, a.z)); if (f > 1.) h = m1 + v / f;
  o = vec4(dec(mix(h, enc(cur), .07)), 1);
}`;

const DOWN = H + /* glsl */ `uniform sampler2D tNew; void main() { vec3 c = textureLod(tNew, vT, 0.).rgb * .25; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += textureLod(tNew, vT + d * uPx, 0.).rgb * .125 + textureLod(tNew, vT + vec2(d.x, 0) * uPx * (i < 2 ? 2. : 0.) + vec2(0, d.y) * uPx * (i < 2 ? 0. : 2.), 0.).rgb * .0625; } o = vec4(c, 1); }`;
const UP = H + /* glsl */ `uniform sampler2D tNew, tOld; void main() { vec3 c = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += textureLod(tNew, vT + vec2(x, y) * uPx, 0.).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; o = vec4(mix(textureLod(tOld, vT, 0.).rgb, c, .6), 1); }`;

const FINAL = H + /* glsl */ `
uniform sampler2D tNew, tGlow, tWide, tColor, tDepth; uniform sampler3D tLut; uniform float uSharp, uEye; uniform vec4 uP; uniform vec3 uCam; uniform mat4 uInv; vec3 E;
/** Depth for what the app draws over the city. Its lawns lie 0.95 m under the land's height and its roads 0.79 (MAP_KINDS), and the two
 *  lands differ by 0.3 m: the ground here counts as 1.25 m lower, so what stands on the app's is not buried. uP: the projection's z and w rows. */
float depth() {
  float d = textureLod(tDepth, vT, 0.).r, k = textureLod(tColor, vT, 0.).a; if (d <= 0. || k < 2. || k >= 4.) return d;
  vec4 q = uInv * vec4(vT * 2. - 1., d, 1); float z = (d * uP.w - uP.y) / (uP.x - d * uP.z) * (1. + 1.25 / max(uCam.z - q.z / q.w, .5));
  return clamp((uP.x * z + uP.y) / (uP.z * z + uP.w), 0., 1.);
}
vec3 look(vec3 c) { c = log2(E * max(c, 1e-7) * 1.1487 / .18); return textureLod(tLut, (clamp((c + 12.5) / 19.5, 0., 1.) * 63. + .5) / 64., 0.).rgb; } // +0.2 EV
void main() {
  gl_FragDepth = depth();
  float shade = uEye * smoothstep(.20, .03, lum(textureLod(tWide, vT, 0.).rgb)); E = (1. + .9 * shade) * mix(vec3(1), vec3(1.16, 1., .80), shade); // near the ground, large shaded areas open up and lose some blue, as they do for the eye
  vec3 g = textureLod(tGlow, vT, 0.).rgb * .045, c = look(textureLod(tNew, vT, 0.).rgb * .955 + g), a = look(textureLod(tNew, vT + vec2(uPx.x, 0), 0.).rgb), b = look(textureLod(tNew, vT - vec2(uPx.x, 0), 0.).rgb), d = look(textureLod(tNew, vT + vec2(0, uPx.y), 0.).rgb), e = look(textureLod(tNew, vT - vec2(0, uPx.y), 0.).rgb);
  vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); c = clamp(c + (c * 4. - a - b - d - e) * uSharp, lo, hi);
  vec2 v = vT - .5; c *= 1. - dot(v, v) * .05; o = vec4(c + (ign(gl_FragCoord.xy + uFrame) - .5) / 255., 1);
}`;

/** The look's table, mats.final's tLut, is for the caller to set. */
export function makePost(renderer, U) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.OrthographicCamera(), scene = new THREE.Scene(), mesh = new THREE.Mesh(tri);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const V2 = () => ({ value: new THREE.Vector2() });
  const mat = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, uniforms: { uPx: V2(), uFrame: U.uFrame, ...u } });
  const T = () => ({ value: null });
  const m = {
    ao: mat(AO, { tDepth: T(), uZ: V2(), uTan: V2(), uOff: V2() }),
    merge: mat(MERGE, { tColor: T(), tAo: T(), tDepth: T(), uInv: U.uInv, uToApp: { value: new THREE.Matrix4() }, cfZone: { value: 0 }, cfZoneMap: T(), cfZoneRect: { value: new THREE.Vector4(0, 0, 1, 1) }, cfStops: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, cfStep: { value: new THREE.Vector2(0, 1) } }),
    taa: mat(TAA, { tNew: T(), tOld: T(), tDepth: T(), uBack: { value: new THREE.Matrix4() }, uStill: { value: 0 }, uJit: V2() }),
    down: mat(DOWN, { tNew: T() }),
    up: mat(UP, { tNew: T(), tOld: T() }),
    final: mat(FINAL, { tNew: T(), tGlow: T(), tWide: T(), tColor: T(), tDepth: T(), uP: { value: new THREE.Vector4() }, uCam: U.uCam, uInv: U.uInv, uEye: { value: 0 }, tLut: T(), uSharp: { value: 0.16 } }),
  };
  Object.assign(m.final, { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true });
  const pass = (mt, to, w, h) => {
    mt.uniforms.uPx.value.set(1 / w, 1 / h);
    mesh.material = mt;
    renderer.setRenderTarget(to);
    renderer.render(scene, cam);
  };
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, ...o });
  let t = null, W = 0, HT = 0;
  /** True when the size changed, so nothing of the last frame is left. */
  function size(w, h) {
    if (w === W && h === HT) return false;
    if (t) [t.main, t.ao, t.merged, ...t.hist, ...t.mips, ...t.ups].forEach((x) => x.dispose());
    W = w;
    HT = h;
    const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType);
    t = { main: rt(w, h, { depthBuffer: true, depthTexture }), ao: rt(w, h, { type: THREE.UnsignedByteType, format: THREE.RedFormat }), merged: rt(w, h), hist: [rt(w, h), rt(w, h)], mips: [], ups: [] };
    for (let i = 1; i < 7; i++) {
      t.mips.push(rt(Math.max(1, w >> i), Math.max(1, h >> i)));
      t.ups.push(rt(Math.max(1, w >> i), Math.max(1, h >> i)));
    }
    return true;
  }
  const still = { n: 0 }, clear = new THREE.Color();
  /** The last pass alone: the picture as it stands, with its depth, to the canvas. */
  const show = () => pass(m.final, null, W, HT);
  /** back: this frame's clip space -> last frame's clip space. resting: the camera did not move. fresh: forget the frames before. */
  function run(camera, back, jit, resting, fresh, mark) {
    const p = camera.projectionMatrix.elements;
    mark("ao");
    m.ao.uniforms.tDepth.value = t.main.depthTexture;
    m.ao.uniforms.uZ.value.set(p[10], p[14]);
    m.ao.uniforms.uTan.value.set(1 / p[0], 1 / p[5]);
    m.ao.uniforms.uOff.value.set(p[8], p[9]);
    if (p[11] === -1) pass(m.ao, t.ao, W, HT);
    else { // the flat 2D view, seen straight down, has no contact shading
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      renderer.setRenderTarget(t.ao);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      renderer.setClearColor(clear, alpha);
    }
    m.merge.uniforms.tDepth.value = t.main.depthTexture;
    m.merge.uniforms.tColor.value = t.main.texture;
    m.merge.uniforms.tAo.value = t.ao.texture;
    pass(m.merge, t.merged, W, HT);
    mark("taa");
    still.n = fresh ? -7 : resting ? still.n + 1 : 0; // from -7 the first frame counts in full, the next as half, and so on
    const u = m.taa.uniforms;
    u.tNew.value = t.merged.texture;
    u.tOld.value = t.hist[0].texture;
    u.tDepth.value = t.main.depthTexture;
    u.uBack.value.copy(back);
    u.uJit.value.copy(jit);
    u.uStill.value = fresh || resting ? Math.max(1 / (still.n + 8), 1 / 400) : 0;
    pass(m.taa, t.hist[1], W, HT);
    t.hist.reverse();
    mark("post");
    let src = t.hist[0].texture, w = W, h = HT;
    for (const d of t.mips) {
      m.down.uniforms.tNew.value = src;
      mesh.material = m.down;
      m.down.uniforms.uPx.value.set(1 / w, 1 / h);
      renderer.setRenderTarget(d);
      renderer.render(scene, cam);
      src = d.texture;
      w = d.width;
      h = d.height;
    }
    for (let i = t.mips.length - 2; i >= 0; i--) {
      m.up.uniforms.tNew.value = src;
      m.up.uniforms.tOld.value = t.mips[i].texture;
      pass(m.up, t.ups[i], t.mips[i + 1].width, t.mips[i + 1].height);
      src = t.ups[i].texture;
    }
    m.final.uniforms.tNew.value = t.hist[0].texture;
    m.final.uniforms.tGlow.value = src;
    m.final.uniforms.tWide.value = t.ups[3].texture;
    m.final.uniforms.uEye.value = Math.min(1, Math.max(0, (90 - camera.position.z) / 60));
    m.final.uniforms.tColor.value = t.main.texture;
    m.final.uniforms.tDepth.value = t.main.depthTexture;
    m.final.uniforms.uP.value.set(p[10], p[14], p[11], p[15]);
    show();
  }
  return { size, run, show, still, mats: m, get main() { return t.main; }, get all() { return t; } };
}
