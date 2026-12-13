// 232k trees: real leaves near the camera, fewer and larger leaves further out, atlas pictures beyond. Swaps are dithered.
import * as THREE from "three";
import { HEAD, LIGHT, PHOTO } from "./light.glsl.js";
import { bakeAtlas, COLS, PROTOS, prototype, R, rng, ROWS } from "./treekit.js";

const DC = 90, D0 = 260, D1 = 620, BAND = 0.14; // metres: sprigs / leaves / large leaves / pictures
const CAP = [2600, 11000], NEAR = 280; // NEAR: leaf shadows reach this far from the middle of the sharp shadow map

const FETCH = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tTree; in uint aI; flat out vec4 vR; flat out vec3 vScale;
vec3 base; vec3 scl; vec2 rot; int proto;
void fetchTree() { int i = int(aI), x = (i % 512) * 2, y = i / 512; vec4 a = texelFetch(tTree, ivec2(x, y), 0), b = texelFetch(tTree, ivec2(x + 1, y), 0);
  base = a.xyz; float q = floor(b.y); proto = int(b.z); scl = vec3(b.x, b.x, a.w); float w = q * .39269908; rot = vec2(cos(w), sin(w)); vR = vec4(fract(b.z), b.w, float(proto), w); vScale = scl; }
vec3 spin(vec3 p) { return vec3(p.x * rot.x - p.y * rot.y, p.x * rot.y + p.y * rot.x, p.z); }
vec3 unspin(vec3 p) { return vec3(p.x * rot.x + p.y * rot.y, p.y * rot.x - p.x * rot.y, p.z); }
`;

const SHADE = /* glsl */ `
flat in vec4 vR; flat in vec3 vScale; uniform vec4 uFade; uniform vec3 uLeaf; // turned to gold, fallen, newly out
void fade(float d) { float n = ng(); if (n > smoothstep(uFade.x, uFade.y, d) || n <= smoothstep(uFade.z, uFade.w, d)) discard; }
/** n = normal turned to the viewer, a = (leaf?, openness, random) */
vec4 leafLight(vec3 P, vec3 n, vec3 a, float d) {
  bool needle = vR.z < 1.5; vec3 c = needle ? mix(vec3(.035, .085, .045), vec3(.07, .13, .075), vR.x) : mix(vec3(.085, .165, .035), vec3(.19, .26, .07), vR.x);
  c = c * (.7 + .6 * a.z) * mix(.8, 1.2, vR.y);
  if (!needle && uLeaf.x + uLeaf.z > 0.) { // as the app's nature/trees.ts: each tree turns on its own days, one in ten goes red
    float late = fract(vR.x * 13.7); vec3 fall = vR.x > .9 ? vec3(.40, .075, .02) : mix(vec3(.56, .385, .025), vec3(.52, .27, .025), vR.x * vR.x);
    c = mix(c, fall * (.7 + .6 * a.z), clamp(uLeaf.x * 1.5 - .5 * late, 0., 1.)); c = mix(c, vec3(.30, .43, .06) * (.7 + .6 * a.z), uLeaf.z * .8);
  }
  c = mix(vec3(.13, .105, .08) * (.35 + 1.3 * a.z), c, a.x);
  if (needle && uCold.x > 0.) c = mix(c, SNOW, a.x * uCold.x * smoothstep(.1, .6, n.z) * smoothstep(.30, .55, vnoise(P * 1.3)) * .85);
  float sv, op; vec3 up = normalize(n + vec3(0, 0, .6)); vec3 amb = ambient(P, up, sv, op); float sh = sunShadow(P, normalize(n + SUN), 1.6), nl = dot(n, SUN);
  float front = max(nl, 0.), back = max(-nl, 0.); vec3 V = normalize(uCam - P);
  vec3 thr = c * vec3(1.15, 1.1, .6); // light that passed through a leaf turns warmer
  sh *= mix(1., .30 + .70 * a.y, a.x); vec3 D = SUNE / PI * sh * mix(c * front, c * front * .65 + thr * back * .35, a.x) + a.x * SUNE * sh * .010 * ggx(n, V, SUN, .45);
  float ao = mix(1., .12 + .68 * a.y, a.x); vec3 A = c * amb * ao;
  vec3 t = A + D; return vec4(haze(t, d), .5 * clamp(lum(A) / max(lum(t), 1e-5), 0., 1.));
}
`;

const LEAF_VERT = FETCH + /* glsl */ `
in vec3 position, normal; in vec4 aux; in vec2 at; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP, vN; out vec3 vA; out vec2 vL;
uniform vec3 uLeaf;
void main() { fetchTree(); if (proto > 1 && aux.x > .5 && aux.z < clamp(uLeaf.y * 1.4 - .4 * fract(vR.x * 13.7), 0., 1.) * 1.01) { gl_Position = vec4(0, 0, -1, 1); return; } vL = at; vP = base + spin(position * scl); vN = spin(normal / scl); vA = aux.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1); }`;
const LEAF_FRAG = HEAD + LIGHT + PHOTO + SHADE + /* glsl */ `
in vec3 vP, vN, vA; in vec2 vL; out vec4 o;
#ifdef SPRIG
/** Cuts a card into leaves on a twig: x = half of the leaf (-1..1 across), y = along, z = which leaf, w < 0 = empty. */
vec4 sprig(vec2 q, bool needle) {
  if (needle) { float s = abs(q.x), k = (q.y - s * .7 + 1.) * 8.; return vec4(q.x, s, floor(k), min(.46 - abs(fract(k) - .5) - s * .16, .95 - s - max(q.y, 0.) * .45)); }
  for (int i = 0; i < 7; i++) {
    float f = float(i / 2), sd = i == 6 ? 0. : i % 2 == 0 ? 1. : -1., w = sd * (1.05 - .16 * f), l = i == 6 ? .80 : .86 - .06 * f;
    vec2 dir = vec2(sin(w), cos(w)), p = (q - vec2(0, i == 6 ? .18 : -.92 + .40 * f + .12 * sd)) / l; float u = dot(p, dir), v = dot(p, vec2(dir.y, -dir.x));
    if (u > 0. && u < 1.) { float e = .62 * pow(u, .55) * pow(1. - u, .85) * (1. + .07 * sin(u * 60.)); if (abs(v) < e) return vec4(v / e, u, float(i), 1); }
  }
  return vec4(0, .5, 9, abs(q.x) < .025 ? 1. : -1.);
}
#endif
void main() {
  float d = distance(uCam, vP); fade(d); vec3 n = normalize(vN), a = vA;
  #ifdef SPRIG
  if (a.x > .5) {
    vec4 s = sprig(vL, vR.z < 1.5); if (s.w < 0.) discard;
    vec3 T = normalize(dFdx(vP) * dFdy(vL.y) - dFdy(vP) * dFdx(vL.y) + 1e-9); n = normalize(n + T * s.x * .5 * sign(dot(T, vec3(.3, .5, .8)))); // the two halves fold up
    a.z = clamp(a.z * .5 + .5 * hash13(vec3(s.z, floor(vA.z * 255.) , 3.)) + .22 * smoothstep(.12, .0, abs(s.x)), 0., 1.2);
  } else n = normalize(n + .9 * (vec3(vnoise(vec3(vL.x * 9., vP.z * 3., 1)), vnoise(vec3(vL.x * 9., vP.z * 3., 5)), .5) - .5));
  if (a.x < .5) a.z = .5 + .9 * (vnoise(vec3(vL.x * 7., vP.z * 2.4, vR.y * 50.)) - .4);
  #endif
  if (dot(n, uCam - vP) < 0.) n = -n; o = leafLight(vP, n, a, d);
}`;
const LEAF_DEPTH = `precision highp float; out vec4 o; void main() { o = vec4(1); }`;

// A picture is a quad facing the camera. Each pixel walks its view ray to the stored depth, so the picture keeps its parallax.
const PIC_VERT = FETCH + /* glsl */ `
in vec2 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform vec4 uOrtho; out vec3 vQ, vD; flat out vec3 vTo;
void main() {
  fetchTree(); vec3 c = vec3(0, 0, .5), to = uOrtho.w > .5 ? unspin(uOrtho.xyz) / scl : unspin(uCam - base) / scl - c, d = normalize(to); vTo = d;
  vec3 s = normalize(cross(vec3(0, 0, 1), d) + vec3(1e-5, 0, 0)), u = cross(d, s); vQ = c + (s * position.x + u * position.y) * ${R}; vD = uOrtho.w > .5 ? -d : vQ - (to + c);
  gl_Position = projectionMatrix * viewMatrix * vec4(base + spin(vQ * scl), 1);
}`;
const PIC_HIT = /* glsl */ `
in vec3 vQ, vD; flat in vec3 vTo; uniform sampler2D tPicA, tPicB; uniform float uAz, uPx;
vec3 spinW(vec3 p) { float c = cos(vR.w), s = sin(vR.w); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
const float EL[6] = float[6](${ROWS.map((e) => ((e * Math.PI) / 180).toFixed(6)).join(",")});
bool hit(vec2 rnd, out vec3 p, out vec4 A, out vec4 B) {
  float a = floor((atan(vTo.y, vTo.x) - uAz) / .39269908 + rnd.x), e = asin(clamp(vTo.z, -1., 1.)); int r = 0;
  for (int i = 0; i < 5; i++) if ((e - EL[i]) / (EL[i + 1] - EL[i]) > rnd.y) r = i + 1;
  float w = uAz + a * .39269908, l = EL[r]; vec3 d = vec3(cos(w) * cos(l), sin(w) * cos(l), sin(l)), s = normalize(cross(vec3(0, 0, 1), d)), u = cross(d, s), q = vQ - vec3(0, 0, .5), v = normalize(vD);
  float k = dot(v, d), t = -dot(q, d) / k, lod = clamp(log2(uPx), 0., 4.); vec2 cell = vec2(mod(a, 16.), float(r) + floor(vR.z) * 6.), uv;
  for (int i = 0; i < 2; i++) { p = q + v * t; uv = clamp(vec2(dot(p, s), dot(p, u)) / ${(2 * R).toFixed(3)} + .5, .01, .99); uv = (cell + uv) / vec2(${COLS}., ${ROWS.length * PROTOS}.);
    A = textureLod(tPicA, uv, lod); B = textureLod(tPicB, uv, lod); if (i == 0 && A.a > .05) t += (B.a / A.a * 2. - 1.) * ${R} / k; }
  p += vec3(0, 0, .5); if (A.a < .02) return false; A.xyz = normalize(A.xyz / A.a * 2. - 1. + 1e-4); B /= A.a; return true;
}`;
const PIC_FRAG = HEAD + LIGHT + PHOTO + SHADE.replace("flat in vec3 vScale;", "flat in vec3 vScale; uniform float uLodScale;") + PIC_HIT.replace("uniform float uAz, uPx;", "uniform float uAz; float uPx;") + /* glsl */ `
out vec4 o; flat in vec3 vBase;
void main() {
  float d = distance(uCam, vBase); fade(d); uPx = length(fwidth(vQ)) / ${((2 * R) / 256).toFixed(6)} * .4;
  vec2 rnd = vec2(ng(), fract(ng() + ign(gl_FragCoord.yx + 17.))); vec3 p; vec4 A, B; if (!hit(rnd, p, A, B) || A.a < max(fract(rnd.x * 7.31 + rnd.y), .04)) discard;
  vec3 P = vBase + spinW(p * vScale); o = leafLight(P, normalize(spinW(A.xyz / vScale)), vec3(B.x, B.y * B.y, B.z), d);
}`;
const PIC_DEPTH = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; flat in vec4 vR; flat in vec3 vScale; flat in vec3 vBase; uniform mat4 viewMatrix, projectionMatrix; out vec4 o;` + PIC_HIT + /* glsl */ `
void main() { vec3 p; vec4 A, B; if (!hit(vec2(.5), p, A, B) || A.a < .4) discard; vec4 c = projectionMatrix * viewMatrix * vec4(vBase + spinW(p * vScale), 1); gl_FragDepth = c.z / c.w; o = vec4(1); }`;

const PIC_V = PIC_VERT.replace("flat out vec3 vTo;", "flat out vec3 vTo; flat out vec3 vBase;").replace("fetchTree(); vec3 c", "fetchTree(); vBase = base; vec3 c");
/** Vertex shader, fragment shader and defines of all that makeTrees draws. */
export const PROGRAMS = [[LEAF_VERT, LEAF_FRAG, { SPRIG: 1 }], [LEAF_VERT, LEAF_FRAG], [LEAF_VERT, LEAF_DEPTH], [PIC_V, PIC_FRAG], [PIC_V, PIC_DEPTH]];

const SIDE = 200; // metres
/** Trees by square of land, so that most are left out or taken by the square. pos: x, y, z, radius. lo, hi: the box round their middles; r: the largest radius. */
export function grid(pos) {
  const by = new Map();
  for (let i = 0; i < pos.length / 4; i++) {
    const k = Math.floor(pos[i * 4] / SIDE) * 1e4 + Math.floor(pos[i * 4 + 1] / SIDE);
    if (!by.has(k)) by.set(k, { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], r: 0, trees: [] });
    const b = by.get(k);
    b.trees.push(i);
    for (let a = 0; a < 3; a++) (b.lo[a] = Math.min(b.lo[a], pos[i * 4 + a])), (b.hi[a] = Math.max(b.hi[a], pos[i * 4 + a]));
    b.r = Math.max(b.r, pos[i * 4 + 3]);
  }
  return [...by.values()].map((b) => ({ ...b, trees: new Uint32Array(b.trees) }));
}
/** What the six planes of a view let through of a square: 0 no tree, 1 each has to be tested, 2 all. */
export function sees(planes, { lo, hi, r }) {
  let all = 2;
  for (const { normal: { x, y, z }, constant } of planes) {
    const most = x * (x > 0 ? hi : lo)[0] + y * (y > 0 ? hi : lo)[1] + z * (z > 0 ? hi : lo)[2] + constant;
    if (most < -r - 0.01) return 0; // the centimetre: rounding
    if (x * (x > 0 ? lo : hi)[0] + y * (y > 0 ? lo : hi)[1] + z * (z > 0 ? lo : hi)[2] + constant < 0.01) all = 1;
  }
  return all;
}

/** The tree shapes and their pictures. Early: the GPU memory the bake lets go of then holds part of the large files. */
export async function makeShapes(renderer, sunDir) {
  const leafC = [], leaf0 = [], leaf1 = [];
  for (let p = 0; p < PROTOS; p++) {
    leafC.push(prototype(p, p < 2 ? 22000 : 34000, p < 2 ? 0.85 : 0.44, true));
    leaf0.push(prototype(p, 6400, 0.72));
    leaf1.push(prototype(p, 1800, 1.35));
  }
  return { leafC, leaf0, leaf1, atlas: await bakeAtlas(renderer, leaf0, Math.atan2(sunDir.y, sunDir.x)) };
}

export function makeTrees({ leafC, leaf0, leaf1, atlas }, raw, U, sunDir) {
  const n = raw.length / 7, r = rng(7);
  const W = 1024, H = Math.ceil(n / 512), data = new Float32Array(W * H * 4);
  const pos = new Float32Array(n * 4);
  const proto = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z, h0, con, , lum] = raw.subarray(i * 7, i * 7 + 7);
    const h = Math.min(h0, con ? 24 : 18) * 1.04, // taller readings are mostly building edges
      far = Math.max(Math.abs(x), Math.abs(y)) > 1700;
    const w = (con ? h * (0.9 + 0.35 * r()) : Math.min(16, Math.max(4.5, h)) * (1 + 0.35 * r())) * (far ? 1.12 : 1);
    proto[i] = con ? Math.floor(r() * 2) : 2 + Math.floor(r() * 4);
    data.set([x, y, z - 0.1, h, w, Math.floor(r() * 16), proto[i] + r() * 0.999, Math.min(1, Math.max(0, lum))], i * 8);
    pos.set([x, y, z + h / 2, Math.max(h, w) * 0.75], i * 4);
  }
  const tTree = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tTree.needsUpdate = true;
  tTree.onUpdate = () => (tTree.image.data = null); // the GPU has it now
  const cells = grid(pos);

  const sunAz = Math.atan2(sunDir.y, sunDir.x);
  let fallen = 0, share = 1;
  const uni = { ...U, tTree: { value: tTree }, tPicA: { value: atlas.rt.textures[0] }, tPicB: { value: atlas.rt.textures[1] }, uAz: { value: sunAz }, uOrtho: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const mat = (vs, fs, fade, extra = {}) =>
    new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, uniforms: { ...uni, uFade: { value: new THREE.Vector4(...fade) }, ...extra } });

  const scene = new THREE.Scene(), shadow = new THREE.Scene(), leafShadow = new THREE.Scene();
  const add = (g, m, cap, to) => {
    const a = new THREE.InstancedBufferAttribute(new Uint32Array(cap), 1);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aI", a);
    g.instanceCount = 0;
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    to.add(o);
    return { g, a, o, n: 0 };
  };
  const copy = (g) => {
    const c = new THREE.InstancedBufferGeometry();
    for (const k in g.attributes) c.setAttribute(k, g.attributes[k]);
    c.setIndex(g.index);
    c.boundingSphere = g.boundingSphere;
    return c;
  };
  const mc = mat(LEAF_VERT, LEAF_FRAG, [-2, -1, DC * (1 - BAND), DC]);
  mc.defines = { SPRIG: 1 };
  const m0 = mat(LEAF_VERT, LEAF_FRAG, [DC * (1 - BAND), DC, D0 * (1 - BAND), D0]);
  const m1 = mat(LEAF_VERT, LEAF_FRAG, [D0 * (1 - BAND), D0, D1 * (1 - BAND), D1]);
  const close = leafC.map((g) => add(g, mc, 600, scene));
  const cast = leaf0.map((g) => add(copy(g), mat(LEAF_VERT, LEAF_DEPTH, [0, 0, 0, 0]), CAP[0], leafShadow));
  const near = leaf0.map((g) => add(copy(g), m0, CAP[0], scene));
  const mid = leaf1.map((g) => add(g, m1, CAP[1], scene));
  const quad = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.boundingSphere = new THREE.Sphere();
    return g;
  };
  const pics = add(quad(), mat(PIC_V, PIC_FRAG, [D1 * (1 - BAND), D1, 1e7, 2e7]), n, scene);
  const toSun = new THREE.Vector4(sunDir.x, sunDir.y, sunDir.z, 1);
  const sh = add(quad(), mat(PIC_V, PIC_DEPTH, [0, 0, 0, 0], { uOrtho: { value: toSun }, uPx: { value: 2 } }), n, shadow);
  /** Tree i is drawn when only `share` of them are. */
  const kept = (i) => share >= 1 || ((i * 2654435761) >>> 0) / 4294967296 < share;
  function castAll() {
    sh.n = 0;
    for (let i = 0; i < n; i++) if (kept(i)) put(sh, i);
    upload(sh);
  }

  const fr = new THREE.Frustum(), M = new THREE.Matrix4(), last = new THREE.Matrix4();
  const put = (s, i) => {
    if (s.n < s.a.array.length) s.a.array[s.n++] = i;
  };
  const all = [...close, ...near, ...mid, pics];
  castAll();
  /** Sorts trees into the three detail sets for this camera. */
  function update(cam) {
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (last.equals(M)) return;
    last.copy(M);
    fr.setFromProjectionMatrix(M, THREE.WebGLCoordinateSystem, cam.reversedDepth);
    for (const s of all) s.n = 0;
    const c = cam.position, pl = fr.planes;
    for (const b of cells) {
      const seen = sees(pl, b);
      if (seen === 0) continue;
      const m = 12, far = Math.hypot(Math.max(b.lo[0] - c.x, 0, c.x - b.hi[0]), Math.max(b.lo[1] - c.y, 0, c.y - b.hi[1]), Math.max(b.lo[2] - c.z, 0, c.z - b.hi[2])) > D1 + m;
      if (seen === 2 && far && share >= 1) { // pictures, all of them
        pics.a.array.set(b.trees, pics.n);
        pics.n += b.trees.length;
        continue;
      }
      for (const i of b.trees) {
        const x = pos[i * 4], y = pos[i * 4 + 1], z = pos[i * 4 + 2], q = -pos[i * 4 + 3];
        let ok = true;
        for (let k = 0; k < 6 && ok && seen === 1; k++) {
          const p = pl[k];
          ok = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant > q;
        }
        if (!ok || !kept(i)) continue;
        const d = Math.hypot(x - c.x, y - c.y, z - c.z);
        if (d < DC + m) put(close[proto[i]], i);
        if (d > DC * (1 - BAND) - m && d < D0 + m) put(near[proto[i]], i);
        if (d > D0 * (1 - BAND) - m && d < D1 + m) put(mid[proto[i]], i);
        if (d > D1 * (1 - BAND) - m) put(pics, i);
      }
    }
    all.forEach(upload);
  }
  function upload(s) {
    s.g.instanceCount = s.n;
    s.o.visible = s.n > 0;
    s.a.clearUpdateRanges();
    s.a.addUpdateRange(0, s.n);
    s.a.needsUpdate = true;
  }
  /** Picks the trees that cast leaf shadows into the sharp map around c. */
  function castNear(c) {
    for (const s of cast) s.n = 0;
    for (let i = 0; i < n; i++) if (kept(i) && Math.abs(pos[i * 4] - c.x) < NEAR && Math.abs(pos[i * 4 + 1] - c.y) < NEAR) put(cast[proto[i]], i);
    cast.forEach(upload);
  }
  /** Follow the sun, the share of leaves fallen (0..1) and the share of trees drawn. True when their shadows change by more than the sun. */
  function dress(sun, drop, keep) {
    toSun.set(sun.x, sun.y, sun.z, 1);
    const shed = Math.abs(drop - fallen) > 0.02 || (drop === 0 && fallen > 0), thinned = keep !== share;
    if (shed) atlas.bake((fallen = drop));
    if (thinned) (share = keep), castAll(), last.identity();
    return shed || thinned;
  }
  return { dress, scene, shadow, leafShadow, castNear, update, atlas, count: () => ({ sprigs: close.reduce((a, s) => a + s.n, 0), leaves: near.reduce((a, s) => a + s.n, 0), large: mid.reduce((a, s) => a + s.n, 0), pictures: pics.n }) };
}
