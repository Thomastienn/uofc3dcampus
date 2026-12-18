// Leaf sprays in place of the tree models' flat crown facets: each kind keeps its trunk, limbs, fruit, colours and shape
// (models/_trees), and cards cut out by a small spray texture stand where its crown's faces were. One material and draw call, as before.
import * as THREE from "three";
import type { Level } from "../../../quality";

type Rgb = [number, number, number];
/** Cards a crown gets per tier: fewer triangles than the facets they replace up close, about as many far off. */
const CARDS: Record<Level, number> = { high: 420, medium: 130, low: 44, verylow: 44 };
/** A conifer's boughs are finer than a leafy twig, so it gets more: with fewer the far tier's crown breaks into clumps. */
const NEEDLE = 2.2;
/** Card area over the crown's faces' area: the sprays are part holes, and some faces lie inside the crown. Frame time follows this, not CARDS. */
const COVER = { broadleaf: 1.7, needle: 1.6 };
/** Height bands a crown's reach is measured in. */
const BANDS = 10;

/** 0..1, the same for every load. */
export function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** geo (a tree model) with the faces `leaf` accepts (by their vertex colour) swapped for cards. Adds lifeSpray, bytes 0..1: the
 *  place on the spray texture, 1 on a card, and how open to the sky the card is (0 deep in the crown). */
export function foliage(geo: THREE.BufferGeometry, tier: Level, needle: boolean, seed: number, leaf: (c: Rgb) => boolean) {
  const at = geo.attributes, idx = geo.index!, names = ["position", "normal", "uv", "color"] as const;
  const keep: number[] = [], faces: number[] = [], areas: number[] = [];
  const v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3();
  const tri = (f: number) => v.map((p, k) => p.fromBufferAttribute(at.position, idx.getX(f + k)));
  let area = 0, y0 = Infinity, y1 = -Infinity;
  for (let f = 0; f < idx.count; f += 3) {
    const i = idx.getX(f);
    if (!leaf([at.color.getX(i), at.color.getY(i), at.color.getZ(i)])) {
      keep.push(i, idx.getX(f + 1), idx.getX(f + 2));
      continue;
    }
    const [a, b, c] = tri(f);
    area += n.copy(b).sub(a).cross(e.copy(c).sub(a)).length() / 2;
    (y0 = Math.min(y0, a.y, b.y, c.y)), (y1 = Math.max(y1, a.y, b.y, c.y));
    faces.push(f), areas.push(area);
  }
  const N = faces.length ? Math.round(CARDS[tier] * (needle ? NEEDLE : 1)) : 0, r = rng(seed), span = Math.max(y1 - y0, 0.1);
  const band = (y: number) => Math.min(BANDS - 1, Math.max(0, Math.floor(((y - y0) / span) * BANDS))), reach = new Float32Array(BANDS).fill(0.2);
  for (const f of faces) for (const p of tri(f)) reach[band(p.y)] = Math.max(reach[band(p.y)], Math.hypot(p.x, p.z));
  const size = Math.sqrt((COVER[needle ? "needle" : "broadleaf"] * area) / Math.max(N, 1)) / 2;

  const kept = new Map<number, number>();
  for (const i of keep) if (!kept.has(i)) kept.set(i, kept.size);
  const bark = kept.size, total = bark + N * 4, out = new THREE.BufferGeometry();
  for (const k of names) {
    const a = at[k], to = new THREE.BufferAttribute(new (a.array.constructor as new (n: number) => THREE.TypedArray)(total * a.itemSize), a.itemSize, a.normalized);
    for (const [i, j] of kept) for (let c = 0; c < a.itemSize; c++) to.setComponent(j, c, a.getComponent(i, c));
    out.setAttribute(k, to);
  }
  const spray = new THREE.BufferAttribute(new Uint8Array(total * 4), 4, true), index = keep.map((i) => kept.get(i)!);
  const s = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), o = out.attributes;
  for (let k = 0; k < N; k++) {
    // a point on the crown's faces, spread evenly over their area
    const want = ((k + r()) / N) * area, f = faces[areas.findIndex((a) => a >= want)] ?? faces[faces.length - 1], [a, b, c] = tri(f), i = idx.getX(f);
    const u = Math.sqrt(r()), w = r();
    n.copy(b).sub(a).cross(e.copy(c).sub(a)).normalize();
    p.copy(a).multiplyScalar(1 - u).addScaledVector(b, u * (1 - w)).addScaledVector(c, u * w);
    const far = Math.hypot(p.x, p.z), open = Math.min(1, 0.25 + 0.5 * (far / reach[band(p.y)]) ** 2 + 0.35 * ((p.y - y0) / span));
    const half = size * (0.75 + 0.5 * r());
    e.set(p.x, 0, p.z).normalize();
    if (needle) {
      // a bough: out and a little down, rolled about its own axis
      t.copy(e).applyAxisAngle(up, (r() - 0.5) * 1.6).setY(-0.35 + 0.5 * r()).normalize();
      s.copy(up).cross(t).normalize().applyAxisAngle(t, (r() - 0.5) * 2);
      p.addScaledVector(t, -0.35 * half);
    } else {
      t.set(r() - 0.5, r() - 0.5, r() - 0.5).addScaledVector(n, 0.25).normalize();
      s.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(t).normalize();
    }
    // lit as part of a round crown, not as a flat card
    e.multiplyScalar(0.55 + 0.45 * (far / reach[band(p.y)])).setY(0.25 + 0.75 * ((p.y - y0) / span)).addScaledVector(n, 0.5)
      .add(v[0].set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7)).normalize();
    for (let q = 0; q < 4; q++) {
      const j = bark + k * 4 + q, x = q === 1 || q === 2 ? 1 : 0, y = q > 1 ? 1 : 0;
      o.position.setXYZ(j, p.x + (s.x * (2 * x - 1) + t.x * (2 * y - 1)) * half, p.y + (s.y * (2 * x - 1) + t.y * (2 * y - 1)) * half, p.z + (s.z * (2 * x - 1) + t.z * (2 * y - 1)) * half);
      o.normal.setXYZ(j, e.x, e.y, e.z);
      for (const g of ["uv", "color"] as const) for (let c = 0; c < at[g].itemSize; c++) o[g].setComponent(j, c, at[g].getComponent(i, c));
      spray.setXYZW(j, (x + (needle ? 1 : 0)) / 2, y, 1, open);
    }
    const j = bark + k * 4;
    index.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  return out.setAttribute("lifeSpray", spray).setIndex(index);
}

/** lifeCut(uv): the spray there: x 1 on a leaf (cut at 0.5), y its lightness. Mips average the leaves away, so the cover is
 *  raised with each, else far crowns thin out. */
export const SPRAY_GLSL = `
uniform sampler2D lifeSprays;
varying vec4 vSpray;
vec2 lifeCut(vec2 uv) {
  vec2 t = texture2D(lifeSprays, uv).rg, dx = dFdx(uv) * vec2(512.0, 256.0), dy = dFdy(uv) * vec2(512.0, 256.0);
  float lod = max(0.0, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)));
  return vec2(t.r * (1.0 + 0.28 * lod), t.g / max(t.r, 0.05));
}`;
/** The sun's shadow of the cards, cut out as they are. */
export function leafShadow() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.lifeSprays = { value: sprayTexture() };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 lifeSpray;\nvarying vec4 vSpray;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpray = lifeSpray;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SPRAY_GLSL}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (vSpray.z > 0.5 && lifeCut(vSpray.xy).x < 0.5) discard;");
  };
  return m;
}

let sprays: THREE.CanvasTexture | undefined;
/** The cards' cut-out, drawn once: a leafy twig (left half) and a conifer bough (right half). r: where leaves are, g: each leaf's lightness. */
export function sprayTexture() {
  if (sprays) return sprays;
  const S = 256, c = Object.assign(document.createElement("canvas"), { width: 2 * S, height: S }), g = c.getContext("2d")!, r = rng(5);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 2 * S, S);
  const leaf = (x: number, y: number, a: number, l: number, w: number, tone: number) => {
    g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y);
    g.fillStyle = `rgb(255,${Math.round(255 * tone)},0)`;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(l * 0.45, -w, l, 0);
    g.quadraticCurveTo(l * 0.45, w, 0, 0);
    g.fill();
  };
  // dark leaves first, the light ones on top; all inside the square, so no card shows its edge
  for (let k = 0; k < 150; k++) {
    const a = r() * 6.283, d = S * 0.36 * Math.sqrt(r());
    leaf(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, a + (r() - 0.5) * 2.4, S * (0.09 + 0.04 * r()), S * 0.045, 0.25 + 0.75 * (k / 150) * (0.7 + 0.3 * r()));
  }
  // the bough grows up the card (v 0 to 1): side twigs off one stem, needles off each
  for (let k = 0; k < 26; k++) {
    const y = 0.06 + 0.8 * (k / 26), side = k % 2 ? 1 : -1, len = 0.42 * (1 - y) ** 0.6 + 0.04, a = side * (0.95 - 0.35 * y);
    for (let q = 0; q < 16; q++) {
      const d = (q / 16) * len, x = S * (1.5 + Math.sin(a) * d), z = S * (y + Math.cos(a) * d * 0.55);
      for (const w of [-1, 1]) leaf(x, z, Math.PI / 2 - a + w * (0.75 + 0.3 * r()), S * 0.062, S * 0.0075, 0.3 + 0.5 * (q / 16) + 0.2 * r());
    }
  }
  sprays = new THREE.CanvasTexture(c);
  sprays.flipY = false;
  sprays.anisotropy = 2;
  return sprays;
}
