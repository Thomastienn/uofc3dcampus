// A broadleaf tree or a pine: its trunk, then branches that grow toward free room in the crown's shape (space colonisation, Runions 2007),
// each as thick as what it carries, then twigs with cards of leaves.
import type { Steps } from "../../../paced.ts";
import type { Crown } from "./crown.ts";
import type { Habit } from "./habits.ts";
import { add, cross, dot, Skeleton, stubs, trunk, turn, unit, type V3 } from "./skeleton.ts";

/** Spots of free room a crown is filled with, the clumps they gather in, and a tip's half thickness (m). */
const ROOM = 1150, CLUMPS = 20, TIP = 0.0055;

export function* branching(c: Crown, h: Habit, r: () => number): Steps<Skeleton> {
  const s = new Skeleton(), span = c.y1 - c.y0;
  // free room: thick near the crown's outside, where the light is
  const spots: V3[] = [], { clumps } = s;
  // gathered in clumps, with darker gaps and sky between them, as crowns are
  for (let k = 0; clumps.length < CLUMPS && k < 2000; k++) {
    const t = 0.06 + 0.88 * r(), a = r() * 6.283, d = c.reach(t, a) * (0.35 + 0.5 * r()), q: V3 = [d * Math.cos(a), c.y0 + span * t, d * Math.sin(a)];
    const apart = 1.5 * Math.cbrt((span * c.wide ** 2) / CLUMPS) * (1 - k / 2500);
    if (clumps.every((o) => Math.hypot(...add(o, q, -1)) > apart)) clumps.push(q);
  }
  const lobe = 0.86 * Math.cbrt((span * c.wide ** 2) / CLUMPS);
  let tried = 0;
  while (spots.length < ROOM && tried++ < ROOM * 60) {
    const x = (2 * r() - 1) * c.wide, z = (2 * r() - 1) * c.wide, t = r(), R = c.reach(t, Math.atan2(z, x)) * 0.94, out = Math.hypot(x, z) / R;
    const q: V3 = [x, c.y0 + span * (0.03 + 0.95 * t), z];
    if (out < 1 && r() < 0.22 + 0.78 * Math.max(out, 2 * t - 1) ** 2 && (r() < 0.05 || clumps.some((o) => Math.hypot(...add(o, q, -1)) < lobe))) spots.push(q);
  }
  const volume = (tried > 0 ? spots.length / tried : 0) * 4 * c.wide ** 2 * span * 1.6, gap = Math.cbrt(volume / spots.length) * (h.open ?? 1), step = gap * 0.42, kill = gap * 0.85;
  // the trunk, and its leader on through the crown
  const fork = c.y0 * h.fork, top = fork + (c.y1 - fork) * h.leader * 0.95, stems = h.stems ?? 1;
  let trunkEnd = 0;
  for (let k = 0; k < stems; k++) {
    const a = (k / stems) * 6.283 + r(), lean: V3 = stems > 1 ? [0.28 * Math.cos(a), 0, 0.28 * Math.sin(a)] : [0, 0, 0];
    const line = trunk(c, stems > 1 ? c.y0 + span * h.leader : top, Math.min(0.4, step), r, 0.03 + 0.12 * h.crook, lean);
    s.run(-1, line, 1, 1);
    trunkEnd = s.p.length;
  }
  // each spot pulls the point nearest to it
  const near = new Int32Array(spots.length).fill(-1), dist = new Float64Array(spots.length).fill(Infinity), kids = new Uint8Array(20000);
  let free = spots.map((_, i) => i), seen = 0;
  for (let round = 0; round < 140 && free.length; round++) {
    for (const i of free)
      for (let j = seen; j < s.p.length; j++) {
        const p = s.p[j], q = spots[i], d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (p[1] >= fork && kids[j] < 3 && d < dist[i]) (dist[i] = d), (near[i] = j);
      }
    seen = s.p.length;
    free = free.filter((i) => dist[i] > kill * kill);
    const pull = new Map<number, V3>();
    for (const i of free) if (near[i] >= 0) pull.set(near[i], add(pull.get(near[i]) ?? [0, 0, 0], unit(add(spots[i], s.p[near[i]], -1))));
    const before = s.p.length;
    for (const [j, d] of pull) {
      const on = s.dir(j), leader = j < trunkEnd;
      const w = add(add(add(unit(d), on, leader ? 0.1 : h.on), [0, 1, 0], h.up), [r() - 0.5, r() - 0.5, r() - 0.5], 2 * h.crook);
      kids[j]++;
      const p = add(s.p[j], unit(w), step * (0.85 + 0.3 * r())), t = (p[1] - c.y0) / span;
      if (t < 1 && Math.hypot(p[0], p[2]) < 1.04 * c.reach(Math.max(0, t), Math.atan2(p[2], p[0]))) s.grow(p, j); // the crown's shape is the model's
    }
    if (s.p.length === before) break;
    yield;
  }
  const n = s.p.length;
  // as thick as what it carries: the load a point's tips add up to, scaled so the trunk is the model's
  const load = new Float64Array(n), tips: number[] = [], child = new Int32Array(n).fill(-1);
  for (let i = n - 1; i >= 0; i--) {
    if (!load[i]) (load[i] = 1), tips.push(i);
    const f = s.from[i];
    if (f >= 0) (load[f] += load[i]), (child[f] < 0 || load[i] > load[child[f]]) && (child[f] = i);
  }
  const e = Math.log(Math.max(...s.from.map((f, i) => (f < 0 ? load[i] : 0)))) / Math.log(c.trunk / Math.sqrt(stems) / TIP);
  for (let i = 0; i < n; i++) s.r[i] = Math.min(TIP * load[i] ** (1 / e), (i < trunkEnd ? 0.92 : 0.6) * c.trunk) * (i < trunkEnd ? 1 - 0.28 * Math.min(1, s.p[i][1] / fork) : 1);
  for (let k = 0; k < 2; k++)
    for (let i = trunkEnd; i < n; i++) if (child[i] >= 0) s.p[i] = [0, 1, 2].map((q) => 0.5 * s.p[i][q] + 0.25 * (s.p[s.from[i]][q] + s.p[child[i]][q])) as V3;
  yield;
  if (h.stubs) stubs(s, trunkEnd, h.stubs, fork * 0.35, fork * 0.98, 0.8, r);
  twigs(s, n, load, trunkEnd, c, h, step, r);
  return s;
}

/** Twigs off the thin branches, turned round them like leaves on a stem, a card or two of leaves on each. */
function twigs(s: Skeleton, n: number, load: Float64Array, trunkEnd: number, c: Crown, h: Habit, step: number, r: () => number) {
  const thin = Array.from({ length: n }, (_, i) => i).filter((i) => i >= trunkEnd && load[i] <= 9), pine = h.leaf === "pine";
  const each = h.cards / Math.max(1, thin.length), long = pine ? h.card * 0.7 : Math.max(0.75 * h.card, 1.1 * step);
  thin.forEach((i, k) => {
    const on = s.dir(i), tip = load[i] === 1, side0 = unit(cross(on, Math.abs(on[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    for (let q = 0, m = Math.max(tip ? 1 : 0, Math.floor(each + r())); q < m; q++) {
      const side = turn(side0, on, (k + q) * 2.4 + 0.5 * r());
      // a tip's first twig goes on from it, the rest leave at about 50 degrees
      let d = unit(add(add(on, side, tip && !q ? 0.25 : 0.7 + 0.7 * r()), [0, 1, 0], 0.12 + 0.25 * h.up));
      const L = long * (0.6 + 0.6 * r()), m3 = 3, foot = add(s.p[i], on, -step * r() * 0.8);
      let p = foot, from = i;
      const line: V3[] = [];
      for (let j = 0; j < m3; j++) {
        p = add(p, d, L / m3);
        line.push(p);
        d = unit(add(d, [r() - 0.5, r() - 0.25, r() - 0.5], 0.45));
      }
      from = s.run(from, line, TIP * 0.75, TIP * 0.35);
      const along = unit(add(line[2], foot, -1));
      // leaves lie rather flat, needles stand round the twig
      const face = pine ? unit([r() - 0.5, r() - 0.5, r() - 0.5]) : unit([1.7 * (r() - 0.5), 0.75, 1.7 * (r() - 0.5)]);
      let across = cross(along, face);
      if (dot(across, across) < 0.05) across = side;
      const size = h.card * (0.8 + 0.45 * r()), at = add(line[pine ? 1 : 0], along, pine ? -0.1 * size : -0.12 * size);
      s.cards.push({ p: at, along, side: unit(across), long: size, wide: size });
      if (pine) s.cards.push({ p: at, along, side: turn(unit(across), along, 1.57), long: size, wide: size });
      if (h.berries && c.fruit && r() < 0.16) s.cards.push({ p: add(line[1], [0, 0.02, 0]), along: unit([r() - 0.5, -1.2, r() - 0.5]), side: unit([r() - 0.5, 0, r() - 0.5]), long: 0.24, wide: 0.24, fruit: true });
    }
  });
}
