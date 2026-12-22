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
    v: number[];
    /** Triangles: point indices a, b, c (hypotenuse a-b, right angle c). */
    t: number[];
  };
}

/** The bare land (lighting/land.ts), m over the terrain height: just under the lowest map fill (MAP_KINDS.grass). */
export const LAND = -0.3;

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

/** The ground surface: planar on each triangle of the file's adaptive mesh (small triangles where the ground bends).
 *  Past the mesh the edge heights carry straight on, so far sites and long roads do not drop off a cliff.
 *  No file: flat at y = 0. */
export function terrain(t?: TerrainFile | null) {
  const m = t?.tin, flat = !m;
  const { x0 = 0, z0 = 0, step = 1, n = 1, w = 0, h = 0, v = [], t: tri = [] } = m ?? {};
  // lattice points (i, j) by key j * N + i; a leaf triangle by its right-angle corner and hypotenuse middle
  const N = n + 1, key = (p: V) => p[1] * N + p[0], hgt = new Map<number, number>(), leaves = new Set<number>();
  for (let k = 0; k < v.length; k += 3) hgt.set(v[k + 1] * N + v[k], v[k + 2] / 10);
  for (let k = 0; k < tri.length; k += 3) {
    const [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]].map((i) => 3 * i);
    leaves.add(key([v[c], v[c + 1]]) * N * N + key([(v[a] + v[b]) / 2, (v[a + 1] + v[b + 1]) / 2]));
  }
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const leaf = (c: V, md: V) => leaves.has(key(c) * N * N + key(md));
  const finest = (a: V, c: V) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) <= 1;
  // which side of the line c-md p is on, signed so a's side is positive
  const side = (c: V, md: V, a: V) => {
    const s = (p: V) => (md[0] - c[0]) * (p[1] - c[1]) - (md[1] - c[1]) * (p[0] - c[0]), sa = Math.sign(s(a));
    return (p: V) => s(p) * sa;
  };
  const roots = (u: number, q: number): [V, V, V] => (u >= q ? [[0, 0], [n, n], [n, 0]] : [[n, n], [0, 0], [0, n]]);

  // the tree as at() has walked it so far: per node 0 not looked at yet, -1 a leaf, else where its two halves are; the two roots first
  const kids = [0, 0];
  /** Ground y at lattice coordinates u, q (clamped to the mesh): the plane of the leaf triangle under it. Down the same tree as
   *  drape's walk, in plain numbers: every car, bus and animal asks each frame, so it allocates nothing. */
  function at(u: number, q: number) {
    u = Math.min(Math.max(u, 0), w - 1e-9), q = Math.min(Math.max(q, 0), h - 1e-9);
    const low = u >= q; // which root (see roots)
    let ax = low ? 0 : n, az = ax, bx = n - ax, bz = bx, cx = bx, cz = ax;
    for (let k = low ? 0 : 1; ; ) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (!kids[k]) {
        if (leaves.has((cz * N + cx) * N * N + mz * N + mx)) kids[k] = -1;
        else if (Math.abs(ax - cx) + Math.abs(az - cz) <= 1) throw new Error(`terrain: no triangle at ${u}, ${q}`); // a broken file
        else kids[k] = kids.push(0, 0) - 2;
      }
      if (kids[k] < 0) break;
      // on a's side of the line c-md, or b's: that half's corners
      const dx = mx - cx, dz = mz - cz, s = dx * (q - cz) - dz * (u - cx), sa = dx * (az - cz) - dz * (ax - cx);
      if (s * Math.sign(sa) >= 0) (bx = ax), (bz = az), (ax = cx), (az = cz), (k = kids[k]);
      else (ax = bx), (az = bz), (bx = cx), (bz = cz), (k = kids[k] + 1);
      (cx = mx), (cz = mz);
    }
    // right angle at c: the point's position along the legs c-a and c-b
    const ha = hgt.get(az * N + ax)!, hb = hgt.get(bz * N + bx)!, hc = hgt.get(cz * N + cx)!;
    const la = ((u - cx) * (ax - cx) + (q - cz) * (az - cz)) / ((ax - cx) ** 2 + (az - cz) ** 2);
    const lb = ((u - cx) * (bx - cx) + (q - cz) * (bz - cz)) / ((bx - cx) ** 2 + (bz - cz) ** 2);
    return hc + la * (ha - hc) + lb * (hb - hc);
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

  /** Ground mesh over the lattice's w x h cells (xyz positions and triangle indices, faces up). */
  function mesh() {
    const pos: number[] = [], index: number[] = [], ids = new Map<number, number>();
    // corners past the edge are clipped on whole lattice steps (triangle edges are axis-aligned or 45 degrees)
    const id = (p: V) => {
      const k = key(p);
      if (!ids.has(k)) ids.set(k, pos.length / 3), pos.push(x0 + p[0] * step, at(p[0], p[1]), z0 + p[1] * step);
      return ids.get(k)!;
    };
    for (let k = 0; k < tri.length; k += 3) {
      let p: V[] = [tri[k], tri[k + 1], tri[k + 2]].map((i) => [v[3 * i], v[3 * i + 1]]);
      if (p.some(([u, q]) => u > w || q > h)) p = cut(cut(p, ([u]) => u - w)[0], ([, q]) => q - h)[0];
      for (let i = 2; i < p.length; i++) {
        const [a, b, d] = [p[0], p[i - 1], p[i]], s = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]);
        if (Math.abs(s) > 1e-9) index.push(...(s > 0 ? [a, b, d] : [a, d, b]).map(id)); // up-facing: x east, z south
      }
    }
    return { pos: new Float32Array(pos), index };
  }

  /** Ground-floor y of a building measured from the 1 m data; undefined if not in the file. */
  const base = (code: string): number | undefined => t?.buildings[code];
  return { y, drape, mesh, base, flat };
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
  const v: number[] = [], index = new Map<number, number>(), t: number[] = [];
  for (let k = 0; k < nv; k++) {
    for (let f = 0; f < 3; f++) q[f * nv + k] += k ? q[f * nv + k - 1] : 0; // wraps in int16 as the delta did
    v.push(q[k], q[nv + k], q[2 * nv + k]), index.set(q[nv + k] * (n + 1) + q[k], k);
  }
  const at = (p: V) => index.get(p[1] * (n + 1) + p[0])!;
  let bit = 0;
  const node = (a: V, b: V, c: V) => {
    const code = (bytes[bit >> 3] >> (bit & 7)) & 3;
    bit += 2;
    if (code === LEAF) return void t.push(at(a), at(b), at(c));
    if (code === ABSENT) return;
    const md: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    node(c, a, md), node(b, c, md);
  };
  node([0, 0], [n, n], [n, 0]), node([n, n], [0, 0], [0, n]);
  const { nv: _, ...rest } = head;
  return { ...rest, tin: { ...head.tin, v, t } };
}
