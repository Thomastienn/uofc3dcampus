// Walks through a link as Explore does, without drawing it: over one floor, across the line and on over the next building's.
import type { Door } from "../src/explore/doors.ts";
import { local, world, type Way } from "../src/explore/links/classify.ts";
import { across, extended, joints, rise } from "../src/explore/links/passage.ts";
import { navigation } from "../src/explore/indoor/walking/navigation.ts";
import type { plans } from "./linkPlans.ts";

const STEP = 0.07, ON = 1.2, ASIDE = 0.6; // m: a frame's walk at 4 m/s, and how far past the other floor's edge counts as there, and how far from the edge of an opening the walks along its sides go: a wall there can stand out a little
const TILT = 0.7; // the steepest a walker's height may change, metres per metre: steps of a stair

export function walker(p: ReturnType<typeof plans>, doors: Door[]) {
  const floors = new Map<string, { hull: ReturnType<typeof navigation>["hull"]; ways: Way[]; y: number }>();
  function floor(id: string) {
    let o = floors.get(id);
    if (!o) {
      const { f, graph, y } = p.floor(id), ways = joints(doors.filter((d) => d.floor === id)).map((j) => j.way);
      floors.set(id, o = { hull: navigation(extended(f, ways).f, graph, undefined, ways).hull, ways, y });
    }
    return o;
  }
  /** What stops a walk through link `d` at its middle and along both sides of each opening, or null. */
  return (d: Door): string | null => {
    const way = d.way!;
    for (const { t: [t0, t1], near, far } of way.stretches) for (const t of [(t0 + t1) / 2, Math.min(t0 + ASIDE, (t0 + t1) / 2), Math.max(t1 - ASIDE, (t0 + t1) / 2)]) {
      const back = Math.min(near, way.slope?.on === "here" ? -way.slope.length : 0) - ON, goal = Math.max(far, way.slope?.on === "there" ? way.slope.length : 0) + ON;
      const [x0, z0] = world(way, t, back), at = { x: x0, z: z0 };
      let on = floor(d.floor), crossed = 0, y = on.y + rise(on.ways, at), s = back;
      for (let k = 0; s < goal; k++) {
        if (k > 2 * (goal - back) / STEP) return `stands still at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}, ${s.toFixed(1)} m out, ${(t1 - t0).toFixed(1)} m wide`;
        Object.assign(at, on.hull.move(at.x, at.z, STEP * way.ux, STEP * way.uz));
        s = local(way, at.x, at.z)[1];
        const w = on.ways.find((o) => across(o, at));
        if (w) on = floor(crossed++ % 2 ? d.floor : d.to!);
        if (crossed > 1) return "goes back and forth between the two floors";
        const h = on.y + rise(on.ways, at);
        if (Math.abs(h - y) > TILT * STEP + 0.02) return `jumps ${(h - y).toFixed(2)} m at ${s.toFixed(1)} m out`;
        y = h;
      }
      if (!crossed) return "never reaches the other floor";
      if (!way.grade && Math.abs(y - floor(d.to!).y) > 0.02) return "ends off the other floor";
    }
    return null;
  };
}
