// Leafy crowns in place of the tree models' flat crown facets: each kind keeps its trunk, limbs, fruit, colours and shape
// (models/_trees). A closed hull inside the crown makes it full and hides what is behind it, and cards cut out by a small spray
// texture stand on its outside. One material and draw call, as before.
import * as THREE from "three";
import type { Level } from "../../../quality";
import { flecks } from "../grown/flecks.ts";

type Rgb = [number, number, number];
/** The levels' tiers, and one for trees a few pixels high. */
export type CrownTier = Level | "speck";
/** A crown per tier (very low and speck: the farthest trees of every level, dressing.ts TREE_UNTIL). cards: how many, times NEEDLE on a
 *  conifer; cover: their area over the hull's, which frame time follows; rings, sides: the hull's; hull: its size over the crown's. */
const CROWN: Record<CrownTier, { cards: number; cover: number; rings: number; sides: number; hull: number }> = {
  high: { cards: 900, cover: 3.2, rings: 6, sides: 10, hull: 0.45 },
  medium: { cards: 320, cover: 2.5, rings: 5, sides: 8, hull: 0.58 },
  low: { cards: 130, cover: 1.9, rings: 4, sides: 7, hull: 0.78 },
  verylow: { cards: 44, cover: 1.4, rings: 4, sides: 6, hull: 0.86 },
  speck: { cards: 10, cover: 1.2, rings: 3, sides: 5, hull: 0.9 },
};
/** A conifer's boughs are finer than a leafy twig, so it gets more: with fewer the far tier's crown breaks into clumps. */
const NEEDLE = 2;
/** Height bands and sectors round the trunk a crown's reach is measured in, and the spots on its faces that measure it. */
const BANDS = 8, SECTORS = 8, SPOTS = 700;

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

/** How far a crown reaches from the trunk (m) at height t (0..1 of the crown's) and angle a, from spots on its faces. */
export function reachOf(spots: number[][], y0: number, span: number) {
  const cell = new Float32Array(BANDS * SECTORS);
  for (const [x, y, z] of spots) {
    const b = Math.min(BANDS - 1, Math.max(0, Math.floor(((y - y0) / span) * BANDS))), s = Math.floor((Math.atan2(z, x) / 6.2832 + 1) * SECTORS) % SECTORS;
    cell[b * SECTORS + s] = Math.max(cell[b * SECTORS + s], Math.hypot(x, z));
  }
  const at = (b: number, s: number) => cell[b * SECTORS + ((s + SECTORS) % SECTORS)];
  // eased over the neighbours: a round crown, not every facet of the model
  const soft = cell.map((c, i) => {
    const b = Math.floor(i / SECTORS), s = i % SECTORS;
    return 0.5 * c + 0.25 * (at(b, s - 1) + at(b, s + 1));
  });
  return (t: number, a: number) => {
    const y = Math.min(BANDS - 1, Math.max(0, t * BANDS - 0.5)), x = ((a / 6.2832 + 1) % 1) * SECTORS - 0.5 + SECTORS;
    const b = Math.floor(y), s = Math.floor(x), up = Math.min(BANDS - 1, b + 1), get = (j: number, i: number) => soft[j * SECTORS + (i % SECTORS)];
    return Math.max(0.15, (1 - (y - b)) * ((1 - x + s) * get(b, s) + (x - s) * get(b, s + 1)) + (y - b) * ((1 - x + s) * get(up, s) + (x - s) * get(up, s + 1)));
  };
}

/** geo (a tree model) with the faces whose vertex colour `leaf` gives a size (a leaf's 1, less for fruit, 0 for bark) swapped for a
 *  hull and cards of that size. Adds lifeSpray, bytes 0..1: the place on the spray texture (on the hull: how much light gets to it, 0), 1 on a card and 0.5 on the hull, and how open to the sky it is there (0 deep in the crown). */
export function foliage(geo: THREE.BufferGeometry, tier: CrownTier, needle: boolean, seed: number, leaf: (c: Rgb) => number) {
  const at = geo.attributes, idx = geo.index!, names = ["position", "normal", "uv", "color"] as const;
  const keep: number[] = [], faces: number[] = [], areas: number[] = [];
  const v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3();
  const tri = (f: number) => v.map((p, k) => p.fromBufferAttribute(at.position, idx.getX(f + k)));
  const grown = (i: number) => leaf([at.color.getX(i), at.color.getY(i), at.color.getZ(i)]);
  let area = 0, y0 = Infinity, y1 = -Infinity;
  for (let f = 0; f < idx.count; f += 3) {
    const i = idx.getX(f);
    if (!grown(i)) {
      keep.push(i, idx.getX(f + 1), idx.getX(f + 2));
      continue;
    }
    const [a, b, c] = tri(f);
    area += n.copy(b).sub(a).cross(e.copy(c).sub(a)).length() / 2;
    (y0 = Math.min(y0, a.y, b.y, c.y)), (y1 = Math.max(y1, a.y, b.y, c.y));
    faces.push(f), areas.push(area);
  }
  const { cards, cover, rings, sides, hull } = CROWN[tier], r = rng(seed), span = Math.max(y1 - y0, 0.1);
  const N = faces.length ? Math.round(cards * (needle ? NEEDLE : 1)) : 0, H = N ? rings * sides + 2 : 0;
  /** A spot on the crown's faces, spread evenly over their area; its face. */
  const spot = (u: number, p: THREE.Vector3) => {
    let lo = 0, hi = faces.length - 1;
    while (lo < hi) areas[(lo + hi) >> 1] < u * area ? (lo = ((lo + hi) >> 1) + 1) : (hi = (lo + hi) >> 1);
    const [a, b, c] = tri(faces[lo]), k = Math.sqrt(r()), w = r();
    p.copy(a).multiplyScalar(1 - k).addScaledVector(b, k * (1 - w)).addScaledVector(c, k * w);
    return faces[lo];
  };
  const p = new THREE.Vector3();
  const reach = reachOf(N ? Array.from({ length: SPOTS }, (_, k) => (spot((k + r()) / SPOTS, p), p.toArray())) : [], y0, span);

  const kept = new Map<number, number>();
  for (const i of keep) if (!kept.has(i)) kept.set(i, kept.size);
  const bark = kept.size, first = bark + H, total = first + N * 4, out = new THREE.BufferGeometry();
  for (const k of names) {
    const a = at[k], to = new THREE.BufferAttribute(new (a.array.constructor as new (n: number) => THREE.TypedArray)(total * a.itemSize), a.itemSize, a.normalized);
    for (const [i, j] of kept) for (let c = 0; c < a.itemSize; c++) to.setComponent(j, c, a.getComponent(i, c));
    out.setAttribute(k, to);
  }
  const spray = new THREE.BufferAttribute(new Uint8Array(total * 4), 4, true), index: number[] = [], o = out.attributes;
  const paint = (j: number, i: number) => {
    for (const g of ["uv", "color"] as const) for (let c = 0; c < at[g].itemSize; c++) o[g].setComponent(j, c, at[g].getComponent(i, c));
  };
  /** Lit as part of a round crown, not as flat faces: the normal at p, and how open to the sky it is there. */
  const round = (to: THREE.Vector3) => {
    const t = (p.y - y0) / span, out = Math.min(1, Math.hypot(p.x, p.z) / reach(t, Math.atan2(p.z, p.x)));
    if (needle) to.set(p.x, 0, p.z).normalize().multiplyScalar(0.6 + 0.4 * out).setY(0.35 + 0.4 * t);
    else to.set(p.x, 0, p.z).normalize().multiplyScalar(out * Math.sqrt(Math.max(0.05, 1 - (2 * t - 1) ** 2))).setY(1.5 * t - 0.3);
    to.normalize();
    return Math.min(1, 0.2 + 0.4 * out * out + 0.45 * t);
  };
  // the hull first, so what it hides is not shaded
  if (H) {
    let skin = 0;
    const lit = Math.min(1, 0.38 + 0.62 * ((hull - CROWN.high.hull) / (CROWN.verylow.hull - CROWN.high.hull))); // deep in the crown it is dark, near the outside as light as the cards
    const at0 = idx.getX(faces.find((f) => grown(idx.getX(f)) === 1) ?? faces[0]), ring = (j: number, i: number) => bark + j * sides + (i % sides);
    for (let k = 0; k < H; k++) {
      const j = Math.floor(k / sides), t = k < rings * sides ? (j + 0.5) / rings : k > rings * sides ? 1 : 0.4 / rings, a = ((k % sides) + 0.5 * (j % 2)) * (6.2832 / sides);
      const R = k < rings * sides ? reach(t, a) * hull * (0.8 + 0.36 * r()) : 0, y = y0 + span * (0.5 + (t - 0.5) * (needle ? 0.92 : hull));
      p.set(Math.cos(a) * R, y, Math.sin(a) * R);
      const open = round(e);
      o.position.setXYZ(bark + k, p.x, p.y, p.z), o.normal.setXYZ(bark + k, e.x, e.y, e.z), paint(bark + k, at0), spray.setXYZW(bark + k, lit, 0, 0.5, open);
    }
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < sides; i++) {
        const q = j % 2, a = ring(j, i), b = ring(j, i + 1), c = ring(j + 1, i + q), d = ring(j + 1, i + q + 1);
        if (!j) index.push(first - 2, a, b);
        if (j === rings - 1) index.push(first - 1, b, a);
        else index.push(a, ring(j + 1, i + q), b, ...(q ? [ring(j, i + 1), c, d] : [b, c, d]));
      }
    const lump = Array.from({ length: H }, () => new THREE.Vector3());
    for (let f = 0; f < index.length; f += 3) {
      const [a, b, c] = v.map((q, k) => q.fromBufferAttribute(o.position, index[f + k]));
      skin += n.copy(b).sub(a).cross(e.copy(c).sub(a)).length() / 2;
      for (const k of [0, 1, 2]) lump[index[f + k] - bark].add(n);
    }
    lump.forEach((l, k) => (l.normalize().add(e.fromBufferAttribute(o.normal, bark + k)).normalize(), o.normal.setXYZ(bark + k, l.x, l.y, l.z)));
    const size = Math.sqrt((cover * skin) / hull ** 2 / N) / 2, s = new THREE.Vector3(), t = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    index.push(...keep.map((i) => kept.get(i)!));
    for (let k = 0; k < N; k++) {
      // on the outside of the crown: inside, the hull hides them
      let f = 0;
      for (let q = 0; q < 5; q++) {
        f = spot((k + r()) / N, p);
        const h = (p.y - y0) / span;
        // round over the top: by the reach alone the upper shoulders stay bald
        if (Math.hypot(Math.hypot(p.x, p.z) / reach(h, Math.atan2(p.z, p.x)), Math.max(0, 2 * h - 1)) > 0.75) break;
      }
      const [a, b, c] = tri(f);
      n.copy(b).sub(a).cross(e.copy(c).sub(a)).normalize();
      if (!needle && k % 4 === 0) {
        // a quarter right on the hull: where the model's crown has a gap it would show as a bald green dome
        const h = r(), a = r() * 6.2832, R = reach(h, a) * (hull + 0.1);
        p.set(Math.cos(a) * R, y0 + span * (0.5 + (h - 0.5) * (hull + 0.1)), Math.sin(a) * R);
        round(n);
      }
      const half = size * (0.75 + 0.5 * r()) * grown(idx.getX(f));
      if (needle) {
        // a bough: out and a little down, rolled about its own axis
        t.set(p.x, 0, p.z).normalize().applyAxisAngle(up, (r() - 0.5) * 1.6).setY(-0.35 + 0.5 * r()).normalize();
        s.copy(up).cross(t).normalize().applyAxisAngle(t, (r() - 0.5) * 2);
        p.addScaledVector(t, -0.35 * half);
      } else {
        // growing up and out of the crown, so bare twigs do too
        t.set(p.x, 0, p.z).normalize().multiplyScalar(0.35).add(v[0].set(r() - 0.5, r() - 0.1, r() - 0.5)).normalize();
        s.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(t).normalize();
      }
      // each clump of the model's crown is lit as a clump: bright on top, in its own shade below
      const open = Math.min(1, Math.max(0, round(e) + 0.2 * n.y));
      e.addScaledVector(n, needle ? 0.2 : 0.4).add(v[0].set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.15)).normalize();
      const j = first + k * 4;
      for (let q = 0; q < 4; q++) {
        const x = q === 1 || q === 2 ? 1 : 0, y = q > 1 ? 1 : 0;
        o.position.setXYZ(j + q, p.x + (s.x * (2 * x - 1) + t.x * (2 * y - 1)) * half, p.y + (s.y * (2 * x - 1) + t.y * (2 * y - 1)) * half, p.z + (s.z * (2 * x - 1) + t.z * (2 * y - 1)) * half);
        // bulging, so the light rolls over a card and does not show it flat
        v[0].copy(s).multiplyScalar(2 * x - 1).addScaledVector(t, 2 * y - 1).multiplyScalar(0.4).add(e).normalize();
        o.normal.setXYZ(j + q, v[0].x, v[0].y, v[0].z), paint(j + q, idx.getX(f)), spray.setXYZW(j + q, (x + (needle ? 1 : 0)) / 2, y, 1, open);
      }
      index.push(j, j + 1, j + 2, j, j + 2, j + 3);
    }
  } else index.push(...keep.map((i) => kept.get(i)!));
  return out.setAttribute("lifeSpray", spray).setIndex(index);
}

/** lifeCut(uv, grain): the spray there: x 1 on a leaf (cut at 0.5), y its lightness, z 1 on a twig (cut at 0.5). Mips average the leaves
 *  away, so the cover is raised with each, else far crowns thin out; grain (-0.5..0.5) makes far twigs, thinner than a pixel, a haze
 *  as thin as they are. */
export const SPRAY_GLSL = `
uniform sampler2D lifeSprays;
varying vec4 vSpray;
float lifeLod = 0.0; // how many times halved the spray was read there
vec3 lifeCut(vec2 uv, float grain) {
  vec4 t = texture2D(lifeSprays, uv);
  vec2 dx = dFdx(uv) * vec2(512.0, 256.0), dy = dFdy(uv) * vec2(512.0, 256.0);
  float lod = max(0.0, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)));
  lifeLod = lod;
  return vec3(t.r * (1.0 + 0.18 * lod), t.g / max(t.r, 0.05), t.a * (1.0 + 0.15 * lod) + grain * clamp(0.35 * (lod - 0.5), 0.0, 0.8));
}
/** The leaves on the hull at p, a spot on the tree (m): their lightness, laid on along the axis the face looks down. */
float lifeHull(vec3 p) {
  vec3 n = abs(cross(dFdx(p), dFdy(p)));
  vec2 uv = n.y > max(n.x, n.z) ? p.xz : n.x > n.z ? p.zy : p.xy;
  return texture2D(lifeSprays, uv * vec2(0.17, 0.34)).b;
}`;
/** The sun's shadow of the cards, cut out as they are. */
export function leafShadow() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.lifeSprays = { value: sprayTexture() };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 lifeSpray;\nvarying vec4 vSpray;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpray = lifeSpray;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SPRAY_GLSL}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (vSpray.z > 0.75 && lifeCut(vSpray.xy, 0.0).x < 0.5) discard;");
    flecks(s);
  };
  return m;
}

let sprays: THREE.DataTexture | undefined;
/** The leaves, drawn once. r: the cards' cut-out, a leafy twig (left half) and a conifer bough (right half), g: each of its leaves' lightness;
 *  b: the hull's leaves, dense and tiling; a: the twigs under the cards' leaves. */
export function sprayTexture() {
  if (sprays) return sprays;
  const S = 256, c = Object.assign(document.createElement("canvas"), { width: 2 * S, height: S }), g = c.getContext("2d", { willReadFrequently: true })!, r = rng(5);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 2 * S, S);
  const leaf = (x: number, y: number, a: number, l: number, w: number, tone: number, ink = `rgb(255,${Math.round(255 * tone)},0)`) => {
    g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y);
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(l * 0.45, -w, l, 0);
    g.quadraticCurveTo(l * 0.45, w, 0, 0);
    g.fill();
  };
  // the hull's leaves first, moved to the blue channel below; those over an edge come back in on the other side
  for (let k = 0; k < 1500; k++) {
    const x = r() * 2 * S, y = r() * S, a = r() * 6.283, l = S * (0.05 + 0.03 * r()), v = Math.round(255 * (0.3 + 0.7 * (k / 1500) * (0.6 + 0.4 * r())));
    for (const i of [-2 * S, 0, 2 * S]) for (const j of [-S, 0, S]) leaf(x + i, y + j, a, l, S * 0.032, 0, `rgb(0,${v},0)`);
  }
  /** What was drawn in green, and a black sheet again. */
  const lift = () => {
    const { data } = g.getImageData(0, 0, 2 * S, S);
    g.resetTransform();
    g.fillStyle = "#000";
    g.fillRect(0, 0, 2 * S, S);
    return data;
  };
  const hull = lift();
  // what winter shows: a fan of forked twigs up the card from its foot, which is toward the limbs, and a bough's stem with side twigs
  const twig = (x: number, y: number, a: number, l: number, w: number) => leaf(x, y, a, l, w, 0, "rgb(0,255,0)");
  for (let k = 0; k < 7; k++) {
    const a = Math.PI / 2 + (k - 3) * 0.24 + 0.1 * (r() - 0.5), l = S * (0.9 - 0.06 * Math.abs(k - 3) - 0.08 * r());
    twig(S / 2, S * 0.03, a, l, S * 0.016);
    for (let q = 2; q < 7; q++) twig(S / 2 + Math.cos(a) * l * q * 0.13, S * 0.03 + Math.sin(a) * l * q * 0.13, a + (q % 2 ? 0.45 : -0.45), l * (0.38 - 0.03 * q), S * 0.009);
  }
  twig(1.5 * S, 0.04 * S, Math.PI / 2, 0.9 * S, S * 0.03);
  for (let k = 0; k < 12; k++) twig(1.5 * S, S * (0.08 + 0.065 * k), Math.PI / 2 + (k % 2 ? 0.9 : -0.9), S * 0.4 * (1 - k / 14), S * 0.018);
  const wood = lift();
  // the leaves, dark ones first, the light ones on top; all inside the square, so no card shows its edge
  // thinning outward with no arms: a star of leaves reads as one giant maple leaf from afar
  for (let k = 0; k < 420; k++) {
    const b = r() * 6.283, d = S * 0.44 * r() ** 0.62;
    leaf(S / 2 + Math.cos(b) * d, S / 2 + Math.sin(b) * d, b + (r() - 0.5) * 3, S * (0.034 + 0.02 * r()), S * 0.019, 0.35 + 0.65 * (k / 420) * (0.7 + 0.3 * r()));
  }
  // the bough grows up the card (v 0 to 1): side twigs off one stem, needles off each
  for (let k = 0; k < 15; k++) {
    const y = 0.06 + 0.8 * (k / 15), side = k % 2 ? 1 : -1, len = 0.42 * (1 - y) ** 0.6 + 0.04, a = side * (0.95 - 0.35 * y);
    for (let q = 0; q < 16; q++) {
      const d = (q / 16) * len, x = S * (1.5 + Math.sin(a) * d), z = S * (y + Math.cos(a) * d * 0.55);
      for (const w of [-1, 1]) leaf(x, z, Math.PI / 2 - a + w * (0.75 + 0.3 * r()), S * 0.052, S * 0.013, 0.3 + 0.5 * (q / 16) + 0.2 * r());
    }
  }
  const { data } = g.getImageData(0, 0, 2 * S, S);
  for (let i = 0; i < data.length; i += 4) (data[i + 2] = hull[i + 1]), (data[i + 3] = wood[i + 1]);
  sprays = new THREE.DataTexture(data, 2 * S, S); // not the canvas: it would multiply the colours by the alpha
  sprays.wrapS = sprays.wrapT = THREE.RepeatWrapping;
  sprays.magFilter = THREE.LinearFilter;
  sprays.minFilter = THREE.LinearMipmapLinearFilter;
  sprays.generateMipmaps = sprays.needsUpdate = true;
  sprays.anisotropy = 2;
  return sprays;
}
