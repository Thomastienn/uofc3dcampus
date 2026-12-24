// Cars found in the campus photo, as one instanced body. The shader paints glass, lamps and tyres by position on the body.
import * as THREE from "three";
import { HEAD, LIGHT, PHOTO } from "./light.glsl.js";
import { rng } from "./treekit.js";

const PLACE = /* glsl */ `
in vec3 position; in vec4 aAt, aMore; in vec3 aTint;
vec3 place(vec3 p) { p *= vec3(aMore.z, 1. + (aMore.z - 1.) * .4, aMore.w); float c = cos(aAt.w), s = sin(aAt.w); vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c); return aAt.xyz + vec3(q, p.z + dot(q, aMore.xy)); }
`;
const VERT = `precision highp float; uniform mat4 viewMatrix, projectionMatrix; in vec3 normal; out vec3 vP, vL, vN, vM; out vec3 vC;` + PLACE + /* glsl */ `
void main() { vL = position; vM = normal; vC = aTint; vP = place(position); float c = cos(aAt.w), s = sin(aAt.w); vN = vec3(normal.x * c - normal.y * s, normal.x * s + normal.y * c, normal.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1); }`;
const FRAG = HEAD + LIGHT + PHOTO + /* glsl */ `
in vec3 vP, vL, vN, vM, vC; out vec4 o;
void main() {
  vec3 N = normalize(vN), V = uCam - vP, p = vL; float d = length(V); V /= d; if (dot(N, V) < 0.) N = -N;
  vec3 base = vC; float rough = .22, f0 = .05, coat = 1., ax = abs(p.x), ay = abs(p.y);
  float tyre = min(length(p.xz - vec2(1.42, .33)), length(p.xz - vec2(-1.38, .33)));
  if (ay > .70 && tyre < .40) { float rim = step(tyre, .22); base = mix(vec3(.018), vec3(.30) * (.45 + .55 * step(.45, fract(atan(p.z - .33, p.x - (p.x > 0. ? 1.42 : -1.38)) * .7958))), rim); if (tyre > .335) base = vec3(.008); coat = rim * .5; rough = mix(.9, .35, rim); }
  else if (p.z < .30) { base = vec3(.02); coat = .2; rough = .8; }
  else if (p.z > .93 && p.z < 1.385 && (abs(vM.y) > .45 ? ax < 1.45 && abs(p.x + .12) > .05 && abs(p.x - 1.05) > .04 : ay < .66)) { base = vec3(.012, .015, .016); rough = .05; f0 = .08; }
  else if (ax > 2.0 && p.z > .60 && p.z < .60 + .13 * smoothstep(.45, .62, ay) && ay > .45) { float q = fract(ay * 14.); base = p.x > 0. ? mix(vec3(.10, .11, .12), vec3(.45, .47, .5), smoothstep(.1, .0, abs(q - .5) - .25)) : vec3(.20, .008, .006) * (.6 + .8 * q); rough = .06; f0 = .12; }
  else if (p.x > 2.12 && p.z < .62 && ay < .5) { base = vec3(.02); rough = .5; }
  else if (ax > 2.15 && ay < .26 && p.z > .5 && p.z < .62) base = vec3(.5);
  else if (ay > .80 && (abs(p.x + .12) < .008 || abs(p.x - 1.02) < .008 || abs(p.x + 1.1) < .008)) base *= .25; // door gaps
  float white = snowAt(vP, N.z, .8); if (white > 0.) { base = mix(base, SNOW, white); coat *= 1. - white; rough = mix(rough, .9, white); }
  float sv, op; vec3 amb = ambient(vP, N, sv, op); float sh = sunShadow(vP, N, 1.), nl = max(dot(N, SUN), 0.), f = fresnel(f0, max(dot(N, V), 0.)) * coat, low = smoothstep(-.1, .7, p.z);
  vec3 R = reflect(-V, N), r = R.z > 0. ? (d < 250. ? mirror(vP, R, rough * 8., op) : sky(R, 3.) * op) : amb * .25;
  vec3 A = base * amb * mix(.35, 1., low) * (1. - f) + r * f * mix(.4, 1., low), D = base * SUNE / PI * nl * sh + SUNE * sh * (coat * f0 * 1.6 + .01) * min(ggx(N, V, SUN, max(rough, .12)), 80.);
  D += base * street(vP, N);
  vec3 t = A + D; o = vec4(haze(t, d), clamp(lum(base * amb) / max(lum(t), 1e-5), 0., 1.));
}`;

/** Side outline along the length, rounded cross-sections, four wheels. Metres; +x is the front. */
function body() {
  const P = [], I = [];
  // x, height of hood or trunk, height of the roof line, half width
  const S = [[-2.27, 0.62, 0.62, 0.7], [-2.24, 0.86, 0.86, 0.82], [-2.1, 0.94, 0.96, 0.87], [-1.75, 0.95, 1.06, 0.9], [-1.2, 0.95, 1.34, 0.91], [-0.8, 0.94, 1.43, 0.92], [-0.1, 0.93, 1.46, 0.92], [0.4, 0.93, 1.42, 0.92], [0.75, 0.93, 1.28, 0.92], [1.2, 0.93, 1.0, 0.91], [1.45, 0.9, 0.92, 0.9], [1.85, 0.84, 0.85, 0.88], [2.12, 0.76, 0.76, 0.82], [2.25, 0.62, 0.62, 0.7]];
  const row = ([x, b, h, w]) => {
    const t = Math.min(1, (h - b) / 0.4), q = w * (0.9 - 0.2 * t), half = [[w * 0.93, 0.2], [w * 0.99, 0.34], [w, 0.55], [w * 0.985, Math.min(0.78, b)], [w * 0.95, b], [q + (w * 0.95 - q) * 0.45, b + (h - b) * 0.55], [q, h - 0.05 * t - 0.01], [q * 0.8, h], [q * 0.4, h + 0.015]];
    return [...half.map(([y, z]) => [x, y, z]), ...half.map(([y, z]) => [x, -y, z]).reverse()];
  };
  const n = row(S[0]).length;
  for (const s of S) for (const p of row(s)) P.push(...p);
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n - 1; j++) I.push(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j, (i + 1) * n + j + 1, i * n + j + 1);
  for (const [i, flip] of [[0, 0], [S.length - 1, 1]]) {
    const o = P.length / 3; // own corners, so the ends keep a crisp edge
    for (const p of row(S[i])) P.push(...p);
    for (let j = 1; j < n - 1; j++) I.push(o, ...(flip ? [o + j + 1, o + j] : [o + j, o + j + 1]));
  }
  for (const x of [1.42, -1.38])
    for (const s of [1, -1]) {
      const o = P.length / 3, k = 18;
      for (const [y, r] of [[0.7, 0.33], [0.925, 0.33], [0.94, 0.3]]) for (let a = 0; a < k; a++) P.push(x + r * Math.cos((a * 6.2832) / k), s * y, 0.33 + r * Math.sin((a * 6.2832) / k));
      P.push(x, s * 0.93, 0.33);
      for (let q = 0; q < 2; q++) for (let a = 0; a < k; a++) I.push(o + q * k + a, o + q * k + ((a + 1) % k), o + q * k + k + ((a + 1) % k), o + q * k + a, o + q * k + k + ((a + 1) % k), o + q * k + k + a);
      for (let a = 0; a < k; a++) I.push(o + 2 * k + a, o + 2 * k + ((a + 1) % k), o + 3 * k);
    }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

export function makeCars(raw, material) {
  const g = body(), n = raw.length / 9, r = rng(11), at = [], more = [], tint = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, w, gx, gy, ...c] = raw.subarray(i * 9, i * 9 + 9), suv = r() < 0.5;
    at.push(x, y, z, w + (r() < 0.5 ? Math.PI : 0)); // the photo does not tell front from back
    more.push(gx, gy, suv ? 1 + 0.06 * r() : 0.94 + 0.1 * r(), suv ? 1.14 + 0.08 * r() : 1);
    const l = c.map((v) => (v / 255) ** 2.2), m = (l[0] + l[1] + l[2]) / 3, s = Math.max(...l) / (Math.min(...l) + 0.01) > 2.1 ? 1.5 : 0.15; // only clear colours stay coloured, shade tints the rest
    tint.push(...l.map((v) => Math.min(0.75, Math.max(0.008, m + (v - m) * s) * (m > 0.35 ? 1.1 : 0.75))));
  }
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute("aMore", new THREE.InstancedBufferAttribute(new Float32Array(more), 4));
  g.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(tint), 3));
  g.instanceCount = n;
  const make = (m) => {
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false; // the shader places the cars
    o.matrixAutoUpdate = false;
    return o;
  };
  const shade = `precision highp float; uniform mat4 viewMatrix, projectionMatrix;${PLACE}void main() { gl_Position = projectionMatrix * viewMatrix * vec4(place(position), 1); }`;
  return { body: make(material(VERT, FRAG)), shade: make(material(shade, `precision highp float; out vec4 o; void main() { o = vec4(1); }`)) };
}
