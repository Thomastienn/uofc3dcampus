// The ways cars take between the roads they drive and the car parks: per lot the shortest way in over OpenStreetMap's service
// roads (driveways and parking aisles), joined where they run together. Pure (no three.js); bake.ts runs it by way of lines.ts.
import { lots } from "./cars/route.ts";
import type { Road } from "./lines.ts";

const NEAR = 60, FAR = 400; // m: the farthest a lot's middle is from the aisle a car parks in, and that aisle from the road
/** Service roads no visitor drives: tags that say so. */
const CLOSED: Record<string, RegExp> = { access: /^(no|delivery)$/, motor_vehicle: /^(no|private|delivery)$/, service: /^(emergency_access|drive-through|alley)$/, psv: /yes|designated/, bus: /yes|designated/ };
export const open = (tags: Record<string, string> = {}) => !Object.entries(CLOSED).some(([k, no]) => no.test(tags[k] ?? ""));

const key = (x: number, z: number) => `${x},${z}`;

/** service: the open service roads' lines (flat x, z); roads: those the traffic drives; parked: the parked cars (x, z, heading each).
 *  shortcut: a one-way aisle may be driven the wrong way; keep the direction if anyone watches a lot that closely */
export function drives(service: number[][], roads: Road[], parked: number[]): Road[] {
  const at = new Map<string, number[]>(), joins = new Map<string, Map<string, number>>();
  const link = (a: string, b: string, d: number) => (joins.get(a) ?? joins.set(a, new Map()).get(a)!).set(b, d);
  for (const p of service) for (let i = 0; i < p.length; i += 2) {
    const k = key(p[i], p[i + 1]);
    at.set(k, [p[i], p[i + 1]]);
    if (!i) continue;
    const j = key(p[i - 2], p[i - 1]), d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (j !== k) link(j, k, d), link(k, j, d);
  }
  // the way back to the nearest road from every point of the service roads (no lot opens on a trunk road)
  const doors = new Set<string>(), all = new Set<string>(), cost = new Map<string, number>(), back = new Map<string, string>();
  for (const r of roads) for (let i = 0; i < r.pts.length; i += 2) {
    const k = key(r.pts[i], r.pts[i + 1]);
    all.add(k);
    if (joins.has(k) && !r.hw.startsWith("trunk")) doors.add(k);
  }
  const open = new Set(doors);
  for (const k of doors) cost.set(k, 0);
  while (open.size) {
    let k = "";
    for (const q of open) if (!k || cost.get(q)! < cost.get(k)!) k = q;
    open.delete(k);
    for (const [q, d] of joins.get(k)!) if (cost.get(k)! + d < (cost.get(q) ?? FAR)) cost.set(q, cost.get(k)! + d), back.set(q, k), open.add(q);
  }
  // each lot's way in: from the point of a service road nearest its middle
  const used = new Map<string, Set<string>>(), use = (a: string, b: string) => (used.get(a) ?? used.set(a, new Set()).get(a)!).add(b);
  for (const l of lots(parked)) {
    let best = "", d = NEAR;
    for (const k of cost.keys()) {
      const [x, z] = at.get(k)!, m = Math.hypot(x - l.x, z - l.z);
      if (m < d && !doors.has(k)) (best = k), (d = m);
    }
    for (let k = best; back.has(k); k = back.get(k)!) use(k, back.get(k)!), use(back.get(k)!, k);
  }
  // as lines from one meeting of ways to the next
  const out: Road[] = [], done = new Set<string>(), ends = (k: string) => all.has(k) || used.get(k)!.size !== 2;
  for (const a of used.keys()) if (ends(a)) for (const b of used.get(a)!) {
    if (done.has(a + b)) continue;
    const run = [a, b];
    while (!ends(run[run.length - 1])) run.push([...used.get(run[run.length - 1])!].find((k) => k !== run[run.length - 2])!);
    done.add(run[run.length - 1] + run[run.length - 2]);
    out.push({ hw: "service", w: 4.5, pts: run.flatMap((k) => at.get(k)!) });
  }
  return out;
}
