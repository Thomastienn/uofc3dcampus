// Ground audit math for bake/auditGround.ts: how far models, bridges and route nodes sit off the drawn terrain. Pure (no DOM).

export type P3 = [number, number, number]; // world x, y, z

/** Gaps between a model's bottom edges (world) and the ground, sampled every `step` m along each edge.
 *  A sample's bottom is the lower of the edge and `under` there (columnMin: model geometry below a mid-wall seam).
 *  float: highest bottom point above the ground (a visible gap; a skirt below the floor hides it);
 *  sink: highest ground above the bottom or the ground-floor plane `floor`, whichever is higher (ground over the walls). */
export function bottomGap(edges: [P3, P3][], floor: number, ground: (x: number, z: number) => number,
  under: (x: number, z: number) => number = () => Infinity, step = 2) {
  const r = { float: -Infinity, sink: -Infinity, floatAt: [0, 0] as [number, number], sinkAt: [0, 0] as [number, number] };
  for (const [p, q] of edges) {
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / step));
    for (let k = 0; k <= n; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[2] + ((q[2] - p[2]) * k) / n;
      const y = Math.min(p[1] + ((q[1] - p[1]) * k) / n, under(x, z));
      const g = ground(x, z);
      if (y - g > r.float) (r.float = y - g), (r.floatAt = [x, z]);
      if (g - Math.max(y, floor) > r.sink) (r.sink = g - Math.max(y, floor)), (r.sinkAt = [x, z]);
    }
  }
  return r;
}

/** Lowest model y near (x, z): min over every triangle edge of `meshes` (local, placed at `at`), sampled every `step` m,
 *  in the 3 x 3 cells of `cell` m around the point. A seam mid-wall (ground-floor edge over a skirt) has geometry under it. */
export function columnMin(meshes: { pos: number[]; tris: number[] }[], at: P3, cell = 1, step = 0.5) {
  const mins = new Map<string, number>(), key = (x: number, z: number) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  for (const { pos: P, tris } of meshes)
    for (let t = 0; t < tris.length; t += 3)
      for (const [u, v] of [[tris[t], tris[t + 1]], [tris[t + 1], tris[t + 2]], [tris[t + 2], tris[t]]]) {
        const n = Math.max(1, Math.ceil(Math.hypot(P[3 * v] - P[3 * u], P[3 * v + 2] - P[3 * u + 2]) / step));
        for (let k = 0; k <= n; k++) {
          const f = k / n, c = key(at[0] + P[3 * u] + (P[3 * v] - P[3 * u]) * f, at[2] + P[3 * u + 2] + (P[3 * v + 2] - P[3 * u + 2]) * f);
          const y = at[1] + P[3 * u + 1] + (P[3 * v + 1] - P[3 * u + 1]) * f;
          if (!(mins.get(c)! <= y)) mins.set(c, y);
        }
      }
  return (x: number, z: number) => {
    let m = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) m = Math.min(m, mins.get(key(x + i * cell, z + j * cell)) ?? Infinity);
    return m;
  };
}

/** Triangle edges with both ends at the model's bottom (skirt or local 0), in world space at `at`.
 *  `min`: lowest y of the whole model, not of this primitive (a roof primitive's own bottom is the roof).
 *  `band`: m above max(lowest vertex, local 0) that still counts as the footprint. */
export function bottomEdges({ pos, tris }: { pos: number[]; tris: number[] }, at: P3, min: number, band = 0.1) {
  const top = Math.max(min, 0) + band, seen = new Set<number>(), out: [P3, P3][] = [];
  const w = (i: number): P3 => [at[0] + pos[3 * i], at[1] + pos[3 * i + 1], at[2] + pos[3 * i + 2]];
  for (let t = 0; t < tris.length; t += 3)
    for (const [a, b] of [[tris[t], tris[t + 1]], [tris[t + 1], tris[t + 2]], [tris[t + 2], tris[t]]]) {
      const k = Math.min(a, b) * 1e7 + Math.max(a, b);
      if (pos[3 * a + 1] > top || pos[3 * b + 1] > top || seen.has(k)) continue;
      seen.add(k), out.push([w(a), w(b)]);
    }
  return out;
}

/** Slope of a walk: |rise| over horizontal run; a rise with no run is a vertical step (Infinity). */
export const grade = (rise: number, run: number) => (run > 0 ? Math.abs(rise) / run : rise ? Infinity : 0);

/** Floor id of a bridge meta.json `joins` value: "02 (OSM level=1)" and "2 (...)" -> "F02"; null if it names no floor. */
export function joinFloor(code: string, s: string) {
  const m = /^\s*(\d+)\b/.exec(s);
  return m ? `${code}/F${m[1].padStart(2, "0")}` : null;
}

/** An exit or building_link edge whose ends are more than `flag` m apart in world height (`worldRise`) but that records
 *  no `rise` or still calls itself step-free: a route would send a wheelchair up a storey. */
export const unmarkedClimb = (e: { rise?: number; accessible: boolean }, worldRise: number, flag: number) =>
  Math.abs(worldRise) > flag + 1e-6 && (e.rise === undefined || e.accessible); // 1e-6: float noise vs build_graph.py's own sum
