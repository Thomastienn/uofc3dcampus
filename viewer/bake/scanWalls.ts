// A scanned plan has no outline: Explore closes it with a box round its walls, and both run on into the next building.
import type { Door } from "../src/explore/doors.ts";
import { outerWalls } from "../src/explore/indoor/walking/partitions.ts";
import { extended, joints } from "../src/explore/links/passage.ts";
import { inside } from "../src/geometry.ts";
import type { plans } from "./linkPlans.ts";

const PART = 0.25, ASIDE = 0.3; // m: the step along a wall, and how far to both sides of it is looked, past what two plans of one wall differ by

/** Per scanned floor, the stretches of its walls and its box that stand in or round the rooms and halls of a floor a link joins to it (the
 *  two show together), [ax, az, bx, bz] each: not drawn (decor.ts). A wall beside a room of its own stays, but where a drawn plan has a
 *  room there too, that one is the truer. */
export function scanWalls(p: ReturnType<typeof plans>, doors: Door[]) {
  const holds = (id: string) => {
    const { f } = p.floor(id), rings = (f.areas ?? []).filter((a) => a.kind).map(({ ring }) => ({ ring, x0: Math.min(...ring.map((q) => q[0])), x1: Math.max(...ring.map((q) => q[0])) }));
    return { scan: f.shell === f.walls!.length, at: (x: number, z: number) => rings.some((r) => x > r.x0 && x < r.x1 && inside([x, z], r.ring)) };
  };
  return Object.fromEntries(p.all().filter((id) => holds(id).scan).map((id) => {
    const { f } = p.floor(id), links = doors.filter((d) => d.floor === id && d.to), next = [...new Set(links.map((d) => d.to!))].map(holds), mine = holds(id);
    const own = f.walls!, walls = [...own, ...outerWalls(extended(f, joints(links).map((j) => j.way)).f)], out: number[] = [];
    if (next.length) for (let i = 0; i < walls.length; i += 4) {
      const [ax, az, bx, bz] = walls.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / PART), nx = ASIDE * (bz - az) / l, nz = -ASIDE * (bx - ax) / l;
      const at = (k: number) => [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
      const over = Array.from({ length: n }, (_, k) => {
        const [x, z] = at(k + 0.5), sides = [[x + nx, z + nz], [x - nx, z - nz]].map(([u, v]) => ({ mine: i < own.length && mine.at(u, v), next: next.filter((b) => b.at(u, v)) }));
        return sides.some((s) => s.next.length) && sides.every((s) => !s.mine || s.next.some((b) => !b.scan));
      });
      for (let k = 0, from = -1; k <= n; k++) {
        const hit = over[k] || k < n && (over[k - 1] || over[k - 2]) && (over[k + 1] || over[k + 2]); // a wall of theirs in between
        if (hit && from < 0) from = k;
        if (hit || from < 0) continue;
        out.push(...[...at(Math.max(0, from - 0.5)), ...at(Math.min(n, k + 0.5))].map((v) => Math.round(v * 100) / 100)); // on into the wall it meets there: a step is that coarse
        from = -1;
      }
    }
    return [id, out];
  }));
}
