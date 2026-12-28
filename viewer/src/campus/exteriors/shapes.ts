// The plain city's file, data/bin/plain.bin: bake/plain.ts writes it, the worker (first/unpack.ts) reads it. No three.js or DOM here.

/** m per unit of the int16 coordinates: ±655 m, as the longest model reaches 641 m from its origin. */
export const STEP = 0.02;
/** A shape in its model's frame: x, y, z per corner in STEPs, and three corner numbers per triangle. */
export interface Shape { pos: number[]; tris: number[] }
/** Per building: its code, the corners and triangles of its walls and roofs, then those of the concrete; in file order. */
export interface PlainHead { codes: [code: string, corners: number, triangles: number, footCorners: number, footTriangles: number][] }

/** The shapes' numbers for the file, one after the other: x, y and z of every corner as the step from the corner before (a shape's first: from
 *  0), then the triangles as how far back their corner is from the next new one (0: it is new). Corners go in the order the triangles
 *  meet them. The low bytes come first, then the high ones, which are nearly all alike: gzip makes a quarter less of it. */
export function packShapes(shapes: Shape[]) {
  const axes: number[][] = [[], [], []], corners: number[] = [], counts: [corners: number, triangles: number][] = [];
  for (const { pos, tris } of shapes) {
    const at = new Map<number, number>();
    let last = [0, 0, 0];
    for (const i of tris) {
      const k = at.get(i);
      corners.push(k === undefined ? 0 : at.size - k);
      if (k !== undefined) continue;
      at.set(i, at.size);
      const p = pos.slice(3 * i, 3 * i + 3);
      axes.forEach((a, d) => a.push(p[d] - last[d]));
      last = p;
    }
    if (at.size > 65535) throw new Error("plain city: a shape of over 65535 corners");
    counts.push([at.size, tris.length / 3]);
  }
  const all = new Int16Array(3 * axes[0].length + corners.length); // a step over ±32767 wraps, and so does the sum that undoes it
  let o = 0;
  for (const a of [...axes, corners]) all.set(a, o), (o += a.length);
  const bytes = new Uint8Array(2 * all.length);
  all.forEach((v, i) => ((bytes[i] = v & 255), (bytes[all.length + i] = (v >> 8) & 255)));
  return { counts, bytes };
}

/** Shapes one after the other as a batch keeps them (plain.ts fill): corners in metres, triangles by the block's corner numbers. ranges: per shape its
 *  first corner and how many, its first index and how many. bounds: its box (lowest x, y, z, highest x, y, z) and the radius of the sphere round
 *  the box's middle that holds it. tops: how many of a shape's indices, its first ones, are of triangles that face up (topsFirst). */
export interface Block { pos: Float32Array; index: Uint32Array; ranges: Uint32Array; bounds: Float32Array; tops?: Uint32Array }

/** packShapes()'s bytes as two blocks, as the file has two shapes per building: the walls and roofs, and the concrete. */
export function unpackShapes(counts: [corners: number, triangles: number][], bytes: Uint8Array): Block[] {
  const n = counts.reduce((s, c) => s + c[0], 0), t = counts.reduce((s, c) => s + c[1], 0), size = 3 * n + 3 * t;
  const blocks = [0, 1].map((k) => {
    const own = counts.filter((_, s) => s % 2 === k), sum = (i: 0 | 1) => own.reduce((s, c) => s + c[i], 0);
    return { pos: new Float32Array(3 * sum(0)), index: new Uint32Array(3 * sum(1)), ranges: new Uint32Array(4 * own.length), bounds: new Float32Array(7 * own.length) };
  });
  const corners = [0, 0], indices = [0, 0]; // in each block so far
  let from = 0, at = 3 * n; // the shape's first corner, and the next index, in the file
  counts.forEach(([nv, nt], s) => {
    const b = s % 2, { pos, index, ranges, bounds } = blocks[b], first = corners[b], mid = [0, 0, 0], k = s >> 1;
    ranges.set([first, nv, indices[b], 3 * nt], 4 * k);
    for (let d = 0; d < 3; d++) {
      let v = 0, lo = Infinity, hi = -Infinity;
      for (let i = 3 * first + d, f = d * n + from; f < d * n + from + nv; i += 3, f++) {
        v = ((v + (bytes[f] | (bytes[size + f] << 8))) << 16) >> 16;
        pos[i] = v * STEP;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      (bounds[7 * k + d] = lo * STEP), (bounds[7 * k + 3 + d] = hi * STEP), (mid[d] = ((lo + hi) / 2) * STEP);
    }
    let far = 0;
    for (let i = 3 * first; i < 3 * (first + nv); i += 3) far = Math.max(far, (pos[i] - mid[0]) ** 2 + (pos[i + 1] - mid[1]) ** 2 + (pos[i + 2] - mid[2]) ** 2);
    bounds[7 * k + 6] = Math.sqrt(far);
    for (let next = first, stop = at + 3 * nt; at < stop; at++) {
      const back = bytes[at] | (bytes[size + at] << 8);
      index[indices[b]++] = next - back;
      if (!back) next++;
    }
    (corners[b] += nv), (from += nv);
  });
  return blocks;
}

/** Puts each shape's triangles that face up before the rest: all that is seen from straight above. */
export function topsFirst(block: Block) {
  const { pos, index, ranges } = block, tops = (block.tops = new Uint32Array(ranges.length / 4));
  for (let k = 0; k < tops.length; k++) {
    const start = ranges[4 * k + 2], own = index.slice(start, start + ranges[4 * k + 3]), rest: number[] = [];
    let at = start;
    for (let t = 0; t < own.length; t += 3) {
      const a = 3 * own[t], b = 3 * own[t + 1], c = 3 * own[t + 2];
      const up = (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]);
      if (up > 1e-3) for (let i = t; i < t + 3; i++) index[at++] = own[i]; // m²: a wall leans by the rounding of its corners
      else rest.push(own[t], own[t + 1], own[t + 2]);
    }
    tops[k] = at - start;
    index.set(rest, at);
  }
  return block;
}
