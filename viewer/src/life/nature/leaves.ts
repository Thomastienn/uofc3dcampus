// Fallen leaves through the fall, on every level but very low: a map of where the broadleaf crowns drop theirs (under each, blown
// a little downwind of the westerlies) that the lawns (grass.ts) draw leaf by leaf, and raked piles beside some of those trees.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { leafPiles } from "../clock";
import { afterNormal, fragDecl, world } from "../glsl";
import { lookDate, onClock, onDressed, patch } from "../hooks";
import { fleet, glbMesh, movers } from "../movers/movers";

const blank = () => Object.assign(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat), { needsUpdate: true });
/** Leaf cover under the crowns 0..1 (red) over a box of the campus (min x, min z, 1 / width, 1 / depth, m); grass.ts reads both. */
export const leafMapU = { value: blank() }, leafBoxU = { value: new THREE.Vector4(0, 0, 1, 1) };
/** m from the main campus's middle (the world origin) the leaves reach: 1.5 m texels at most. shortcut: the other campuses and the
 *  city trees farther out get none; tile the map if they need them. */
const REACH = 1500;
const CELL = 1; // m per texel, at most
const SIDE = 2048; // texels, at most
const PILES = 0.18; // share of broadleaf trees with a raked pile by them
const MAX_PILES = 400;
const WIND = [0.92, 0.39]; // downwind of a westerly, x east, z south (trees.ts sway)

/** Scattered leaves, drawn per pixel. lifeLeaves(p, cover): at world p (m), leaves over a share cover of the ground, in three
 *  layers; rgb their colour, a how much of the pixel they cover. Past a few pixels a leaf each layer shows its average, so far
 *  lawns never flicker. */
export const LEAVES_GLSL = `
vec4 lifeHash4(vec2 p) {
  vec4 q = fract(p.xyxy * vec4(0.1031, 0.103, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
vec4 lifeLeafLayer(vec2 p, float s, float cover, float px) {
  vec2 id = floor(p / s), f = fract(p / s) - 0.5;
  vec4 h = lifeHash4(id + s * 97.0);
  float a = 6.2832 * h.y, c = cos(a), sn = sin(a);
  vec2 q = mat2(c, sn, -sn, c) * (f - (h.zw - 0.5) * 0.08);
  // a leaf pointed at both ends, narrow (ash) to round (aspen), its tip inside the cell however it turns
  float L = 0.45, t = q.x / L;
  float e = max(abs(q.y) - mix(0.17, 0.3, h.w) * (1.0 - t * t), abs(q.x) - L); // under 0 inside
  float aa = px / s, leaf = 1.0 - smoothstep(-aa, aa, e);
  // linear: aspen and ash gold to amber, a few rusty maple reds, the oldest brown
  vec3 col = h.z < 0.4 ? mix(vec3(0.78, 0.5, 0.05), vec3(0.7, 0.36, 0.03), h.w)
    : h.z < 0.7 ? vec3(0.62, 0.27, 0.03) : h.z < 0.82 ? vec3(0.5, 0.09, 0.02) : vec3(0.3, 0.15, 0.05);
  col *= (0.8 + 0.4 * fract(h.x * 7.13)) * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.015 + aa, abs(q.y))) * step(abs(t), 0.85)); // midrib
  float far = smoothstep(0.15, 0.5, aa);
  return vec4(mix(col, vec3(0.58, 0.3, 0.05), far), mix(step(h.x, cover), cover, far) * mix(leaf, 0.3, far));
}
vec4 lifeLeaves(vec2 p, float cover) {
  float px = length(fwidth(p));
  vec4 o = vec4(0.0), l;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    l = lifeLeafLayer(mat2(cos(k * 2.1), sin(k * 2.1), -sin(k * 2.1), cos(k * 2.1)) * p + k * 3.7, 0.16 + 0.03 * k, cover, px);
    o = vec4(o.rgb * (1.0 - l.a) + l.rgb * l.a, o.a * (1.0 - l.a) + l.a); // premultiplied, each layer over the last
  }
  return vec4(o.rgb / max(o.a, 1e-4), o.a);
}`;

type Crown = { x: number; z: number; r: number };

/** Each broadleaf copy in the trees batch (map/dressing.ts marks evergreens' vertices lifeNeedle 1): its base and crown radius, m. */
function broadleaf(b: THREE.BatchedMesh) {
  const needle = b.geometry.getAttribute("lifeNeedle"), m = new THREE.Matrix4(), box = new THREE.Box3();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), out: Crown[] = [];
  b.updateMatrixWorld(true);
  for (let i = 0; i < b.instanceCount; i++) {
    const g = b.getGeometryIdAt(i);
    if (needle.getX(b.getGeometryRangeAt(g)!.vertexStart)) continue;
    b.getMatrixAt(i, m).premultiply(b.matrixWorld).decompose(p, q, s);
    b.getBoundingBoxAt(g, box);
    out.push({ x: p.x, z: p.z, r: Math.max(1.5, ((box.max.x - box.min.x + box.max.z - box.min.z) / 4) * s.x) });
  }
  return out;
}

const rand = (x: number, z: number, k: number) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/** Where the piles go: by about one broadleaf tree in six, at its crown's edge. x, z, yaw, size. */
const pilesBy = (trees: Crown[]) => trees.filter((t) => rand(t.x, t.z, 1) < PILES).slice(0, MAX_PILES).map((t) => {
  const a = rand(t.x, t.z, 2) * 6.28, d = t.r * (0.7 + 0.4 * rand(t.x, t.z, 3));
  return [t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, a, 0.9 + 0.5 * rand(t.x, t.z, 4)];
});

/** The cover map: a soft disc under each crown, a little downwind, deeper round each pile. */
function litter(trees: Crown[], piles: number[][]) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const t of trees) (x0 = Math.min(x0, t.x - 2 * t.r)), (z0 = Math.min(z0, t.z - 2 * t.r)), (x1 = Math.max(x1, t.x + 2 * t.r)), (z1 = Math.max(z1, t.z + 2 * t.r));
  const w = Math.min(SIDE, Math.ceil((x1 - x0) / CELL)), h = Math.min(SIDE, Math.ceil((z1 - z0) / CELL));
  const kx = w / (x1 - x0), kz = h / (z1 - z0), f = new Float32Array(w * h);
  const splat = (x: number, z: number, r: number, amount: number) => {
    for (let j = Math.max(0, Math.floor((z - r - z0) * kz)); j <= Math.min(h - 1, (z + r - z0) * kz); j++)
      for (let i = Math.max(0, Math.floor((x - r - x0) * kx)); i <= Math.min(w - 1, (x + r - x0) * kx); i++) {
        const d = ((x0 + (i + 0.5) / kx - x) ** 2 + (z0 + (j + 0.5) / kz - z) ** 2) / (r * r);
        if (d < 1) f[j * w + i] += amount * (1 - d);
      }
  };
  for (const t of trees) splat(t.x + WIND[0] * 0.3 * t.r, t.z + WIND[1] * 0.3 * t.r, 1.7 * t.r, 1.6);
  for (const [x, z, , size] of piles) splat(x, z, 2.2 * size, 1);
  const tex = new THREE.DataTexture(Uint8Array.from(f, (v) => Math.min(1, v) * 255), w, h, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1; // rows of any width
  tex.needsUpdate = true;
  leafMapU.value.dispose();
  leafMapU.value = tex;
  leafBoxU.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0));
}

export function leaves(st: Stage) {
  let im: THREE.InstancedMesh | undefined, piles: number[][] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const show = () => {
    if (!im) return;
    piles.forEach(([x, z, yaw, size], i) =>
      im!.setMatrixAt(i, m.compose(p.set(x, st.y(x, z) + MAP_KINDS.grass.y, z), q.setFromAxisAngle(up, yaw), s.setScalar(size))));
    im.instanceMatrix.needsUpdate = true;
    im.count = leafPiles(lookDate()) ? piles.length : 0;
    st.redraw();
  };
  onDressed((url, [b]) => {
    if (url !== "/models/_trees/batch.glb") return;
    const trees = broadleaf(b as THREE.BatchedMesh).filter((t) => Math.max(Math.abs(t.x), Math.abs(t.z)) < REACH);
    if (!trees.length) return;
    piles = pilesBy(trees);
    litter(trees, piles);
    show();
  });
  glbMesh("/models/_props/leaf_pile.glb").then(({ geo, mat }) => {
    // the mound wears the same leaves as the lawns, packed, over its own colour darkened as the leaves beneath
    patch(mat, "pile", (sh) => {
      world(sh);
      fragDecl(sh, LEAVES_GLSL);
      afterNormal(sh, `{ vec4 lf = lifeLeaves(vLifeW.xz + vLifeW.y * vec2(0.7, -0.5), 0.98);
        diffuseColor.rgb = mix(lifeBase * 0.45, lf.rgb, lf.a); }`);
    });
    im = fleet(geo, mat, MAX_PILES);
    movers(st, "furniture", () => {}).add(im);
    show();
    setInterval(show, 60e3);
    onClock(show);
  });
}
