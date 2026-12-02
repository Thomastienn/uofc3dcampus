// Ground audit math for bake/auditGround.ts: how far models, bridges and route nodes sit off the drawn terrain. Pure (no DOM).

export type P3 = [number, number, number]; // world x, y, z

/** Gaps between a model's bottom edges (world) and the ground, sampled every `step` m along each edge.
 *  float: highest bottom point above the ground (a visible gap; a skirt below the floor hides it);
 *  sink: highest ground above the bottom or the ground-floor plane `floor`, whichever is higher (ground over the walls). */
export function bottomGap(edges: [P3, P3][], floor: number, ground: (x: number, z: number) => number, step = 2) {
  const r = { float: -Infinity, sink: -Infinity, floatAt: [0, 0] as [number, number], sinkAt: [0, 0] as [number, number] };
  for (const [p, q] of edges) {
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / step));
    for (let k = 0; k <= n; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / n, y = p[1] + ((q[1] - p[1]) * k) / n, z = p[2] + ((q[2] - p[2]) * k) / n;
      const g = ground(x, z);
      if (y - g > r.float) (r.float = y - g), (r.floatAt = [x, z]);
      if (g - Math.max(y, floor) > r.sink) (r.sink = g - Math.max(y, floor)), (r.sinkAt = [x, z]);
    }
  }
  return r;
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
