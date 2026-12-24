// Grass blades around the camera. One fixed grid of tufts wraps around with it; the shader looks up land class, ground height and photo colour.
import * as THREE from "three";
import { HEAD, LIGHT, PHOTO } from "./light.glsl.js";
import { rng } from "./treekit.js";

const SIDE = 400, CELL = 0.17, BLADES = 5, REACH = (SIDE * CELL) / 2; // tufts per side, metres per tuft

const VERT = HEAD.replace(/float ign[^\n]+/, "") + /* glsl */ `
in vec3 position; in vec2 at; in uvec2 aCell; uniform sampler2D tCore; uniform vec4 uCold; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D tGroundZ, tFlatS; out vec3 vP, vN; out vec2 vL; flat out vec4 vG;
vec2 mapUv(vec2 p, float h) { return vec2(p.x + h, h - p.y) / (2. * h); }
void main() {
  gl_Position = vec4(0, 0, -1, 1); vec2 c0 = floor(uCam.xy / ${CELL}) - ${SIDE / 2}., c = c0 + mod(vec2(aCell) - c0, ${SIDE}.); // same tuft stays at the same place
  vec3 r = hash33(vec3(mod(c, 2048.) + .5, 4.)), q = hash33(vec3(mod(c, 2048.) + .5, 9.)); vec2 g = (c + r.xy) * ${CELL}; float d = distance(vec3(g, uCam.z - 1.7), uCam);
  float far = 1. - smoothstep(${(REACH * 0.55).toFixed(1)}, ${(REACH * 0.98).toFixed(1)}, length(g - uCam.xy)); if (far <= r.z || q.z < uCold.x * 1.5) return; // snow lies over most blades
  vec4 k = textureLod(tFlatS, mapUv(g, 1700.), 0.); float lawn = k.r, wood = k.g; vec3 ph = textureLod(tCore, mapUv(g, 800.), 1.).rgb; if (max(lawn, wood) < .5 && (k.b > .5 || ph.g < max(ph.r, ph.b) * 1.10 || max(abs(g.x), abs(g.y)) > 790.)) return; // the map, or green in the photo
  if (max(lawn, wood) > .5 && ph.b > ph.g * .93) return; // paths the map does not know
  float h = (wood > lawn ? .10 + .16 * q.x * q.x : .06 + .06 * q.x) * (.6 + .8 * vnoise(vec3(g * .7, 2.))), a = q.y * 6.2832; vec2 t = vec2(cos(a), sin(a));
  vec2 f = vec2(g.x + 2000., 2000. - g.y) / 4. - .5, w = fract(f); ivec2 i = ivec2(f); // the same two triangles as the ground mesh
  #define Z(a, b) texelFetch(tGroundZ, i + ivec2(a, b), 0).r
  float z0 = Z(0, 0), z2 = Z(1, 1), z1 = w.y > w.x ? Z(0, 1) : Z(1, 0), z = w.y > w.x ? z0 + w.y * (z1 - z0) + w.x * (z2 - z1) : z0 + w.x * (z1 - z0) + w.y * (z2 - z1); vec2 side = t * position.x * max(1.3, d * .2) + vec2(-t.y, t.x) * position.y; vP = vec3(g + side * vec2(1), z - .01 + position.z * h);
  vP.xy += (vec2(-t.y, t.x) * at.x * .6 + (r.xy - .5) * .8) * h * position.z * position.z; vN = normalize(vec3((r.xy - .5) * .9, 1) + vec3(t * sign(position.x) * .3, 0)); vL = vec2(position.z, at.y); vG = vec4(g, q.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1);
}`;
const FRAG = HEAD + LIGHT + PHOTO + /* glsl */ `
in vec3 vP, vN; in vec2 vL; flat in vec4 vG; out vec4 o;
void main() {
  vec3 N = normalize(vN), V = uCam - vP; float d = length(V); V /= d; vec3 c = photo(vG.xy, vec2(.25, 0), vec2(0, .25)); float y0 = max(lum(c), 1e-3), y = max(y0, .085), dim = smoothstep(.085, .03, y0); // the photo has its own shadows: there the colour is a guess
  c = mix(c * y / y0, vec3(.78, 1.10, .45) * y, mix(.3, .9, dim)) * (.8 + .65 * fract(vG.z * 7. + vL.y)); c = mix(c, vec3(1.35, 1.2, .7) * y, step(.86, fract(vG.w * 13. + vL.y * 3.)) * .8); // some dry blades
  c = mix(c, max(lum(c), .06) * vec3(1.35, 1.12, .66), uCold.z);
  float sv, op; vec3 amb = ambient(vP, vec3(0, 0, 1), sv, op); float sh = sunShadow(vP, vec3(0, 0, 1), 1.), up = vL.x;
  float nl = max(dot(N, SUN), 0.), thr = pow(max(dot(-V, SUN), 0.), 3.); vec3 A = c * amb * (.6 + .5 * up), D = c * SUNE / PI * sh * (nl * (.75 + .5 * up) + thr * .9 * up) + SUNE * sh * .006 * up * ggx(N, V, SUN, .4);
  D += c * street(vP, N);
  vec3 t = A + D; o = vec4(haze(t, d), .5 * clamp(lum(A) / max(lum(t), 1e-5), 0., 1.));
}`;

export function makeGrass(U) {
  const g = new THREE.InstancedBufferGeometry(), r = rng(3), P = [], T = [], I = [];
  for (let b = 0; b < BLADES; b++) {
    const x = (r() - 0.5) * CELL * 1.1, y = (r() - 0.5) * CELL * 1.1, h = 0.6 + 0.6 * r(), lean = (r() - 0.5) * 2, o = P.length / 3, id = r();
    for (const [w, z] of [[-1, 0], [1, 0], [-0.8, 0.55], [0.8, 0.55], [0, 1]]) {
      P.push(x + w * 0.0035, y, z * h);
      T.push(lean, id);
    }
    I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const cells = new Uint16Array(SIDE * SIDE * 2);
  for (let i = 0; i < SIDE * SIDE; i++) cells.set([i % SIDE, Math.floor(i / SIDE)], i * 2);
  const cell = new THREE.InstancedBufferAttribute(cells, 2);
  cell.gpuType = THREE.IntType;
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("at", new THREE.Float32BufferAttribute(T, 2));
  g.setAttribute("aCell", cell);
  g.setIndex(I);
  g.instanceCount = SIDE * SIDE;
  const o = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide }));
  o.frustumCulled = false; // the shader places it
  o.matrixAutoUpdate = false;
  return o;
}
