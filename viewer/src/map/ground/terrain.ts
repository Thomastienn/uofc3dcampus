// Ground heights from data/terrain.json (scripts/fetch_terrain.py): the surface the viewer draws and the map draped on it.
// Pure (no DOM): bake.ts drapes the map fills, lighting/land.ts draws the ground; campus/load.ts, map/dressing.ts and route/ stand buildings, trees and routes on it.

export interface TerrainFile {
  datumM: number;
  /** The window: nx x nz cells of `step` m from (x0, z0); the ground spans their centres. */
  x0: number;
  z0: number;
  step: number;
  nx: number;
  nz: number;
  /** Ground-floor y per building code, metres. */
  buildings: Record<string, number>;
  /** The ground: an adaptive mesh (scripts/rtin.py) on a lattice of `step` m from (x0, z0), point (i, j) at
   *  x0 + i * step, z0 + j * step; an n x n tile cut to w x h cells. */
  tin: {
    x0: number;
    z0: number;
    step: number;
    n: number;
    w: number;
    h: number;
    /** Points: i, j, decimetres above datumM. */
    v: ArrayLike<number>;
    /** Triangles: point indices a, b, c (hypotenuse a-b, right angle c). */
    t: ArrayLike<number>;
    /** The splits the triangles come from, when read from terrain.bin (decodeTerrain): per node ~triangle for a leaf, GONE where nothing
     *  is, else where its two halves are; the two roots first. */
    kids?: Int32Array;
  };
}

/** The bare land (lighting/land.ts), m over the terrain height: just under the lowest map fill (MAP_KINDS.grass). */
export const LAND = -0.3;
const GONE = -0x7fffffff; // see tin.kids

type V = [number, number]; // x, z

/** Split a convex polygon by the line f = 0: [f <= 0 side, f >= 0 side]. */
function cut(poly: V[], f: (p: V) => number): [V[], V[]] {
  const a: V[] = [], b: V[] = [];
  poly.forEach((p, k) => {
    const q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 0) a.push(p);
    if (fp >= 0) b.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq), m: V = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
      a.push(m), b.push(m);
    }
  });
  return [a, b];
}

/** Cut a polygon along the lines f(p) = k for each k in ks (ascending, f linear): the pieces. */
function sliceAt(poly: V[], f: (p: V) => number, ks: number[]): V[][] {
  const fs = poly.map(f), lo = Math.min(...fs), hi = Math.max(...fs), out: V[][] = [];
  let rest = poly;
  for (const k of ks) {
    if (k <= lo || k >= hi) continue;
    const [a, b] = cut(rest, (p) => f(p) - k);
    if (a.length > 2) out.push(a);
    rest = b;
  }
  if (rest.length > 2) out.push(rest);
  return out;
}

/** Split a polygon at a <= p[axis] <= b: [below, between, above] with the side (-1, 0, 1), empty ones dropped. */
function bands(poly: V[], axis: 0 | 1, a: number, b: number): [V[], number][] {
  const [lo, rest] = cut(poly, (p) => p[axis] - a), [mid, hi] = cut(rest, (p) => p[axis] - b);
  return ([[lo, -1], [mid, 0], [hi, 1]] as [V[], number][]).filter(([p]) => p.length > 2);
}

/** Corner normals of a mesh as int16, four to a corner: each the sum of its triangles' by area, as three.js computes them. */
function normals(p: Float32Array, index: Uint32Array) {
  const sum = new Float32Array(p.length), out = new Int16Array((p.length / 3) * 4);
  for (let k = 0; k < index.length; k += 3) {
    const a = 3 * index[k], b = 3 * index[k + 1], c = 3 * index[k + 2];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
    (sum[a] += x), (sum[a + 1] += y), (sum[a + 2] += z), (sum[b] += x), (sum[b + 1] += y), (sum[b + 2] += z), (sum[c] += x), (sum[c + 1] += y), (sum[c + 2] += z);
  }
  for (let i = 0, o = 0; i < sum.length; i += 3, o += 4) {
    const k = 32767 / (Math.sqrt(sum[i] ** 2 + sum[i + 1] ** 2 + sum[i + 2] ** 2) || 1);
    (out[o] = sum[i] * k), (out[o + 1] = sum[i + 1] * k), (out[o + 2] = sum[i + 2] * k);
  }
  return out;
}

/** The ground surface: planar on each triangle of the file's adaptive mesh (small triangles where the ground bends).
 *  Past the mesh the edge heights carry straight on, so far sites and long roads do not drop off a cliff.
 *  No file: flat at y = 0. */
export function terrain(t?: TerrainFile | null) {
  const m = t?.tin, flat = !m;
  const { x0 = 0, z0 = 0, step = 1, n = 1, w = 0, h = 0, v = [], t: tri = [] } = m ?? {};
  // lattice points (i, j) by key j * N + i; a leaf triangle by its right-angle corner and hypotenuse middle: asked for offline only
  const N = n + 1, key = (p: V) => p[1] * N + p[0];
  let known: Map<number, number> | undefined;
  const leaves = () => {
    if (known) return known;
    known = new Map();
    for (let k = 0; k < tri.length; k += 3) {
      const [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]].map((i) => 3 * i);
      known.set(key([v[c], v[c + 1]]) * N * N + key([(v[a] + v[b]) / 2, (v[a + 1] + v[b + 1]) / 2]), k / 3);
    }
    return known;
  };
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const leaf = (c: V, md: V) => leaves().has(key(c) * N * N + key(md));
  const finest = (a: V, c: V) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) <= 1;
  // which side of the line c-md p is on, signed so a's side is positive
  const side = (c: V, md: V, a: V) => {
    const s = (p: V) => (md[0] - c[0]) * (p[1] - c[1]) - (md[1] - c[1]) * (p[0] - c[0]), sa = Math.sign(s(a));
    return (p: V) => s(p) * sa;
  };
  const roots = (u: number, q: number): [V, V, V] => (u >= q ? [[0, 0], [n, n], [n, 0]] : [[n, n], [0, 0], [0, n]]);

  // terrain.bin brings the tree of splits; without it (terrain.json) it grows as at() walks it: 0 not looked at yet
  const kids: Int32Array | number[] = m?.kids ?? [0, 0];
  /** Ground y at lattice coordinates u, q (clamped to the mesh): the plane of the leaf triangle under it. Down the same tree as
   *  drape's walk, in plain numbers: every car, bus and animal asks each frame, so it allocates nothing. */
  function at(u: number, q: number) {
    u = Math.min(Math.max(u, 0), w - 1e-9), q = Math.min(Math.max(q, 0), h - 1e-9);
    const again = on(u, q, true);
    if (again === again) return again; // not NaN
    const low = u >= q; // which root (see roots)
    let ax = low ? 0 : n, az = ax, bx = n - ax, bz = bx, cx = bx, cz = ax;
    let of = 0;
    for (let k = low ? 0 : 1; ; ) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (!kids[k]) {
        const leaf = leaves().get((cz * N + cx) * N * N + mz * N + mx);
        if (leaf !== undefined) kids[k] = ~leaf;
        else if (Math.abs(ax - cx) + Math.abs(az - cz) <= 1) throw new Error(`terrain: no triangle at ${u}, ${q}`); // a broken file
        else kids[k] = (kids as number[]).push(0, 0) - 2;
      }
      if (kids[k] === GONE) throw new Error(`terrain: no triangle at ${u}, ${q}`);
      if (kids[k] < 0) { of = 3 * ~kids[k]; break; }
      // on a's side of the line c-md, or b's: that half's corners
      const dx = mx - cx, dz = mz - cz, s = dx * (q - cz) - dz * (u - cx), sa = dx * (az - cz) - dz * (ax - cx);
      if (s * Math.sign(sa) >= 0) (bx = ax), (bz = az), (ax = cx), (az = cz), (k = kids[k]);
      else (ax = bx), (az = bz), (bx = cx), (bz = cz), (k = kids[k] + 1);
      (cx = mx), (cz = mz);
    }
    const ia = 3 * tri[of], ib = 3 * tri[of + 1], swap = v[ia] !== ax || v[ia + 1] !== az; // the file may name a and b the other way round
    const hc = v[3 * tri[of + 2] + 2] / 10;
    (last[0] = cx), (last[1] = cz), (last[2] = ax - cx), (last[3] = az - cz), (last[4] = bx - cx), (last[5] = bz - cz);
    (last[6] = hc), (last[7] = v[(swap ? ib : ia) + 2] / 10 - hc), (last[8] = v[(swap ? ia : ib) + 2] / 10 - hc);
    return on(u, q, false);
  }
  // the triangle asked for last: right angle c, legs to a and b, c's height and the rise along each leg. The next point is often in it
  const last = new Float64Array(9);
  /** The height at u, q on that triangle; `within`: NaN if the point is not inside it. */
  function on(u: number, q: number, within: boolean) {
    const du = u - last[0], dq = q - last[1], la = (du * last[2] + dq * last[3]) / (last[2] ** 2 + last[3] ** 2), lb = (du * last[4] + dq * last[5]) / (last[4] ** 2 + last[5] ** 2);
    return !within || (la > 0 && lb > 0 && la + lb < 1) ? last[6] + la * last[7] + lb * last[8] : NaN;
  }

  /** Ground y (m) at world x, z. */
  const y = (x: number, z: number) => (flat ? 0 : at((x - x0) / step, (z - z0) / step));

  // where the ground along each mesh edge bends (whole lattice steps: every triangle edge crosses them there), so a fill
  // past the edge is cut only there; built on the first drape
  let edges: Record<string, number[]> | undefined;
  const bends = (p: number[]) => p.flatMap((_, k) => (k > 0 && k < p.length - 1 && Math.abs(p[k - 1] + p[k + 1] - 2 * p[k]) > 1e-9 ? [k] : []));
  const profile = (len: number, f: (k: number) => number) => bends(Array.from({ length: len + 1 }, (_, k) => f(k)));

  /** Flat fill triangles (xyz, one colour and one y per triangle) cut along the mesh's triangles, each piece raised
   *  onto the ground, so it lies exactly on the drawn surface at its own height above it. */
  function drape(pos: number[], col: number[]) {
    if (flat) return { pos, col };
    edges ??= { "u-1": profile(h, (k) => at(0, k)), u1: profile(h, (k) => at(w, k)), "q-1": profile(w, (k) => at(k, 0)), q1: profile(w, (k) => at(k, h)) };
    const P: number[] = [], C: number[] = [];
    for (let k = 0; k < pos.length; k += 9) {
      const y0 = pos[k + 1], c = col.slice(k, k + 3);
      const emit = (p: V[]) => {
        for (let i = 2; i < p.length; i++) {
          const [a, b, d] = [p[0], p[i - 1], p[i]];
          if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) < 1e-9) continue; // sliver
          for (const [u, q] of [a, b, d]) P.push(x0 + u * step, y0 + at(u, q), z0 + q * step), C.push(...c);
        }
      };
      // down the bintree, cutting the piece along each split line until it is in one leaf
      const walk = (p: V[], a: V, b: V, c: V): void => {
        if (p.length < 3) return;
        const md = mid(a, b);
        if (leaf(c, md)) return emit(p);
        if (finest(a, c)) return; // a sliver on a line past the mesh's edge
        const [other, own] = cut(p, side(c, md, a));
        walk(own, c, a, md), walk(other, b, c, md);
      };
      const lat: V[] = [0, 3, 6].map((o) => [(pos[k + o] - x0) / step, (pos[k + o + 2] - z0) / step]);
      for (const [pu, su] of bands(lat, 0, 0, w))
        for (const [p, sq] of bands(pu, 1, 0, h)) {
          if (su === 0 && sq === 0) {
            const [lo, hi] = cut(p, ([u, q]) => q - u); // the two roots: q <= u, q >= u
            walk(lo, ...roots(1, 0)), walk(hi, ...roots(0, 1));
          } else if (su === 0) sliceAt(p, ([u]) => u, edges[`q${sq}`]).forEach(emit);
          else if (sq === 0) sliceAt(p, ([, q]) => q, edges[`u${su}`]).forEach(emit);
          else emit(p); // past a corner: level
        }
    }
    return { pos: P, col: C };
  }

  /** Ground mesh over the lattice's w x h cells (xyz positions, triangle indices, faces up, and int16 normals, four to a corner). */
  function mesh() {
    const nv = v.length / 3, pos = new Float32Array(3 * nv), more: number[] = [], index = new Uint32Array(tri.length), extra: number[] = [], ids = new Map<number, number>();
    // a corner past the edge belongs to cut triangles only, which name their own: it goes to the edge, unused
    for (let k = 0; k < 3 * nv; k += 3) {
      const u = Math.min(v[k], w), q = Math.min(v[k + 1], h);
      (pos[k] = x0 + u * step), (pos[k + 1] = v[k + 2] / 10), (pos[k + 2] = z0 + q * step);
    }
    let n = 0;
    // corners past the edge are clipped on whole lattice steps (triangle edges are axis-aligned or 45 degrees)
    const id = (p: V) => {
      const k = key(p);
      if (!ids.has(k)) ids.set(k, nv + more.length / 3), more.push(x0 + p[0] * step, at(p[0], p[1]), z0 + p[1] * step);
      return ids.get(k)!;
    };
    for (let k = 0; k < tri.length; k += 3) {
      const a = 3 * tri[k], b = 3 * tri[k + 1], c = 3 * tri[k + 2];
      if (v[a] > w || v[b] > w || v[c] > w || v[a + 1] > h || v[b + 1] > h || v[c + 1] > h) {
        const p = cut(cut([a, b, c].map((i): V => [v[i], v[i + 1]]), ([u]) => u - w)[0], ([, q]) => q - h)[0];
        for (let i = 2; i < p.length; i++) {
          const [a, b, d] = [p[0], p[i - 1], p[i]], s = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]);
          if (Math.abs(s) > 1e-9) extra.push(...(s > 0 ? [a, b, d] : [a, d, b]).map(id)); // up-facing: x east, z south
        }
        continue;
      }
      const up = (v[b + 1] - v[a + 1]) * (v[c] - v[a]) - (v[b] - v[a]) * (v[c + 1] - v[a + 1]) > 0;
      (index[n++] = tri[k]), (index[n++] = up ? tri[k + 1] : tri[k + 2]), (index[n++] = up ? tri[k + 2] : tri[k + 1]);
    }
    const all = new Float32Array(3 * nv + more.length), idx = new Uint32Array(n + extra.length);
    all.set(pos), all.set(more, 3 * nv), idx.set(index.subarray(0, n)), idx.set(extra, n);
    return { pos: all, index: idx, normal: normals(all, idx) };
  }

  /** Ground-floor y of a building measured from the 1 m data; undefined if not in the file. */
  const base = (code: string): number | undefined => t?.buildings[code];
  /** The mesh's shape, for cutting along its facets (fills/shapes.ts); null: flat. */
  const tree = m ? { x0, z0, step, n, w, h, leaf } : null;
  return { y, drape, mesh, base, flat, tree };
}
export type Terrain = ReturnType<typeof terrain>;

/** data/bin/terrain.bin (bake/terrain.ts) as readBin returns it: head = the terrain file without tin.v and tin.t, then planar
 *  delta-coded int16 i, j, height (head.nv points), then the tree shape, 2 bits per node, 4 to a byte, low bits first. */
export interface TerrainBin { buf: ArrayBuffer; body: number; head: Omit<TerrainFile, "tin"> & { nv: number; tin: Omit<TerrainFile["tin"], "v" | "t"> } }

/** Shape node codes: a leaf triangle, one split into its two children (c, a, md) and (b, c, md), or none (cut away). */
export const LEAF = 0, SPLIT = 1, ABSENT = 2;

/** The terrain file back: points as stored, triangles in depth-first order from the two roots (see roots in terrain()). */
export function decodeTerrain({ buf, body, head }: TerrainBin): TerrainFile {
  const { nv, tin } = head, { n } = tin, q = new Int16Array(buf, body, 3 * nv), bytes = new Uint8Array(buf, body + 6 * nv);
  const v = new Int16Array(3 * nv), N = n + 1, mask = (1 << (33 - Math.clz32(nv))) - 1, slots = new Int32Array(mask + 1); // a hash table: 1 + the point at i, j
  const slot = (i: number, j: number) => {
    let s = Math.imul(j * N + i, 0x9e3779b1) >>> 7 & mask;
    for (; slots[s]; s = (s + 1) & mask) { const p = 3 * (slots[s] - 1); if (v[p] === i && v[p + 1] === j) break; }
    return s;
  };
  let i = 0, j = 0, y = 0;
  for (let k = 0; k < nv; k++) {
    (v[3 * k] = i = (i + q[k]) << 16 >> 16), (v[3 * k + 1] = j = (j + q[nv + k]) << 16 >> 16), (v[3 * k + 2] = y = (y + q[2 * nv + k]) << 16 >> 16); // wraps in int16 as the delta did
    slots[slot(i, j)] = k + 1;
  }
  let bit = 0, leaf = 0, free = 2;
  const most = (bytes.length * 4) >> 1, t = new Uint32Array(3 * most + 3), kids = new Int32Array(8 * bytes.length + 4);
  // a, b, c: a node's corners, and which points they are (-1: none, on a node cut away)
  const node = (k: number, ax: number, az: number, bx: number, bz: number, cx: number, cz: number, a: number, b: number, c: number) => {
    const code = (bytes[bit >> 3] >> (bit & 7)) & 3;
    bit += 2;
    if (code === LEAF) return void ((kids[k] = ~leaf), (t[3 * leaf] = a), (t[3 * leaf + 1] = b), (t[3 * leaf++ + 2] = c));
    if (code === ABSENT) return void (kids[k] = GONE);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, m = slots[slot(mx, mz)] - 1, to = (kids[k] = free);
    free += 2;
    node(to, cx, cz, ax, az, mx, mz, c, a, m), node(to + 1, bx, bz, cx, cz, mx, mz, b, c, m);
  };
  const at = (i: number, j: number) => slots[slot(i, j)] - 1, [o, e, d, f] = [at(0, 0), at(n, n), at(n, 0), at(0, n)];
  node(0, 0, 0, n, n, n, 0, o, e, d), node(1, n, n, 0, 0, 0, n, e, o, f);
  const { nv: _, ...rest } = head;
  return { ...rest, tin: { ...head.tin, v, t: t.slice(0, 3 * leaf), kids: kids.slice(0, free) } };
}
