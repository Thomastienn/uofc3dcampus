// A spruce or larch: a straight trunk with whorls of boughs that sag and lift their tips, side shoots along each, sprays of needles on them.
import type { Steps } from "../../../paced.ts";
import type { Crown } from "./crown.ts";
import type { Habit } from "./habits.ts";
import { add, cross, Skeleton, trunk, turn, unit, type V3 } from "./skeleton.ts";

const UP: V3 = [0, 1, 0];
export function* whorls(c: Crown, h: Habit, r: () => number): Steps<Skeleton> {
  const s = new Skeleton(), { gap, boughs, hang, wide } = h.whorl!, H = c.y1, line = trunk(c, H, 0.4, r, 0.02);
  line.forEach((p, i) => s.grow(p, i - 1, Math.max(0.012, c.trunk * (1 - (i / (line.length - 1)) ** 1.15))));
  const stem = s.p.length, at = (y: number) => Math.min(stem - 1, Math.max(1, Math.round((y / H) * (stem - 1))));
  /** A spray along d from p, its flat side about up, rolled by `roll`. */
  const spray = (p: V3, d: V3, long: number, roll: number, broad = wide) => {
    const side = cross(d, UP);
    s.cards.push({ p, along: d, side: turn(unit(side[0] || side[2] ? side : [1, 0, 0]), d, roll), long, wide: long * broad });
  };
  // the top shoot
  spray(add(s.p[stem - 1], UP, -0.35), UP, 0.75, 0, 0.5), spray(add(s.p[stem - 1], UP, -0.35), UP, 0.75, 1.57, 0.5);
  let a = r() * 6.283;
  for (let y = c.y0 + 0.25; y < H - 0.25; y += gap * (0.75 + 0.5 * r()) * (1 - 0.35 * (y / H))) {
    const t = (y - c.y0) / (H - c.y0), n = Math.max(3, Math.round(boughs * (1 - 0.35 * t)));
    a += 1.1;
    for (let k = 0; k < n; k++) {
      const b = a + ((k + 0.5 * (r() - 0.5)) / n) * 6.283, y1 = y + 0.6 * gap * (r() - 0.5), from = at(y1);
      const L = (c.wide * (1 - t) ** 0.92 * (0.78 + 0.3 * r()) + 0.18) * 0.93, out: V3 = [Math.cos(b), 0, Math.sin(b)];
      // young boughs near the top reach up, old ones lie level, then hang under their own weight, and all lift their tips
      const lift = 0.95 * t ** 1.4 + 0.08 - 0.42 * hang * (1 - t), m = Math.max(3, Math.min(7, Math.round(L / 0.35)));
      let p = add(s.p[from], UP, y1 - s.p[from][1]), last = from; // a bough leaves the trunk between two of its points
      const R = 0.008 + 0.0085 * L, points: V3[] = [p];
      for (let q = 1; q <= m; q++) {
        const u = q / m, e = lift - 0.5 * hang * (1 - 0.6 * t) * Math.sin(3.1 * u) + 0.55 * u * u * hang;
        p = add(p, unit(add([out[0], Math.tan(Math.max(-1, Math.min(1.2, e))), out[2]], [r() - 0.5, 0, r() - 0.5], 0.12)), L / m);
        points.push(p);
        last = s.grow(p, last, R * (1 - 0.8 * u));
      }
      const spot = (u: number): [V3, V3] => {
        const q = Math.min(m - 1, Math.floor(u * m)), d = add(points[q + 1], points[q], -1);
        return [add(points[q], d, u * m - q), unit(d)];
      };
      // side shoots, shorter toward the tip, hanging a little; the bare inside of an old bough has none
      const shoots = Math.max(2, Math.round((L * 0.86) / 0.15)), bare = Math.min(0.3, 0.12 + 0.03 * L);
      for (let q = 0; q < shoots; q++) {
        const u = bare + (1 - bare) * ((q + 0.4 * r()) / shoots), [o, d] = spot(u), flat = unit(cross(d, UP)), w = q % 2 ? 1 : -1;
        const long = (Math.min(0.85, 0.42 * L) * (1 - u) ** 0.65 + 0.24) * (0.85 + 0.35 * r());
        const g = unit(add(add(d, flat, w * (1.05 - 0.45 * u)), UP, -0.42 * hang * r() * 1.6 + 0.05));
        spray(add(o, g, -0.04), g, long, (r() - 0.5) * 1.5 + (q % 5 === 4 ? 1.3 : 0));
      }
      const [o, d] = spot(0.93);
      spray(add(o, d, -0.2), d, 0.5, (r() - 0.5) * 0.8);
      if (L > 0.9) spray(spot(0.5)[0], spot(0.5)[1], 0.6, 1.2 + r() * 0.8);
    }
    yield;
  }
  return s;
}
