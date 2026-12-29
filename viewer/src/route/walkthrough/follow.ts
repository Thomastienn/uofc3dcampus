// GPS on a route: each fix moves the walker to the nearest point of the route (indoor fixes are 15–40 m off, so a raw dot
// jumps through walls), the you-are-here dot sits there too, and a fix clearly off the route for a while finds a new route
// from where the user is. Indoors the dead-reckoned spot (map/location/reckon.ts) stands in for the fix when there is one,
// so steps move the walker too. The play button still plays the walk-through; while it plays, fixes leave the walker alone.
import * as THREE from "three";
import type { NavNode } from "../../../../schema/floorplan";
import { onLocated, type Position } from "../../map/location/gps.ts";
import { ui, type PoiRef, type View } from "../../ui/store.ts";
import { THERE } from "../voice/due.ts";
import type { Track } from "./walk.ts";

const POOR_M = 50; // fixes worse than this say nothing: no snap, no off-route count
const MIN_M = 10; // snap distance never under this, however sure the fix claims to be
const OFF_ACC_M = 25; // only fixes this good can say the user left the route
const OFF_MS = 8000; // off the route this long: route again from the user
const BACK_M = 15; // after the first snap, look this far back along the route...
const AHEAD_M = 80; // ...and this far ahead first, so a parallel corridor or a loop's start does not win

/** Nearest point on the route to (x, z), horizontally, among segments within [lo, hi] metres along it that touch floor (any when null). */
export function nearestOnRoute(t: Track, floors: string[], x: number, z: number, lo: number, hi: number, floor: string | null) {
  let best: { s: number; d: number } | null = null;
  for (let i = 1; i < t.pts.length; i++) {
    if (t.cum[i] < lo || t.cum[i - 1] > hi || (floor && floors[i - 1] !== floor && floors[i] !== floor)) continue;
    const [ax, , az] = t.pts[i - 1], [bx, , bz] = t.pts[i];
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    const k = len2 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    const d = Math.hypot(ax + dx * k - x, az + dz * k - z);
    if (!best || d < best.d) best = { s: t.cum[i - 1] + k * (t.cum[i] - t.cum[i - 1]), d };
  }
  return best;
}

/** Where a fix puts the walker: metres along the route, "off" (a good fix away from it), or null (too poor to tell).
 *  s: the walker's last snapped spot, null before the first snap (then the whole route is searched). */
export function snapFix(t: Track, floors: string[], fix: Pick<Position, "x" | "z" | "accuracy">, s: number | null, floor: string | null) {
  if (fix.accuracy > POOR_M) return null;
  const tol = Math.max(fix.accuracy, MIN_M);
  const near = (lo: number, hi: number) => {
    const h = nearestOnRoute(t, floors, fix.x, fix.z, lo, hi, floor);
    return h && h.d <= tol ? h.s : null;
  };
  const hit = (s !== null ? near(s - BACK_M, s + AHEAD_M) : null) ?? near(-Infinity, Infinity);
  return hit ?? (fix.accuracy <= OFF_ACC_M ? "off" : null);
}

interface Walk {
  nodes: NavNode[];
  track: Track;
  s: number;
  playing: boolean;
}
interface FollowHooks {
  walk(): Walk | null;
  scrub(s: number): void;
  /** Put the you-are-here dot on the route (null: back at the raw fix). */
  pin(at: THREE.Vector3 | null): void;
  /** The tracked floor indoors, else null. */
  floor(): string | null;
  /** A new route from `from` to what is left of this one, for walk w. */
  route(from: PoiRef, w: Walk): Promise<void>;
  setView(v: View): void;
}

export function gpsFollow(h: FollowHooks) {
  let walk: Walk | null = null, s: number | null = null, offSince = 0, rerouting = false;
  /** The route starts where the user is, or a fix was on it: only then can they leave it, not while planning a walk from somewhere
   *  else. Kept while the route's start is the same: other prices or weather make a new walk of it. */
  let joined = false, start: unknown;

  async function reroute(p: Position) {
    const w = h.walk(), view = ui.get().walk?.view;
    if (!ui.get().route || !w) return;
    rerouting = true;
    const floorId = h.floor() ?? undefined;
    try {
      await h.route({ kind: "here", name: "Your location", sub: "GPS", x: p.x, z: p.z, floorId }, w);
      if (view && view !== "map" && h.walk()) h.setView(view); // a new route drops back to the map view
    } finally {
      rerouting = false;
    }
  }

  onLocated((p) => {
    const w = h.walk();
    if (w !== walk) (walk = w), (s = null), (offSince = 0);
    const from = ui.get().route?.from;
    if (from !== start) (start = from), (joined = !!from && "kind" in from && from.kind === "here");
    if (!w || w.playing || rerouting || ui.get().route?.busy) return;
    const hit = snapFix(w.track, w.nodes.map((n) => n.floorId), p, s, h.floor());
    if (hit === null) return;
    if (hit === "off") {
      if (!joined) return;
      if (s !== null) (s = null), h.pin(null);
      offSince ||= p.timestamp;
      if (p.timestamp - offSince >= OFF_MS) void reroute(p);
      return;
    }
    s = hit;
    joined = true;
    offSince = 0;
    h.scrub(s);
    const u = ui.get().walk;
    if (u && !u.live) ui.set({ walk: { ...u, live: true } });
    h.pin(new THREE.Vector3(...w.track.at(s).p));
  });

  return {
    /** The user walks this route: it starts where they are, or a fix was on it, and none has them at its end yet. Unlike the walk's `live`, still so
     *  while a new route from them is found. */
    walking: () => {
      const from = ui.get().route?.from;
      if (walk && walk === h.walk() && s !== null && s >= walk.track.cum.at(-1)! - THERE) return false;
      return !!from && (("kind" in from && from.kind === "here") || (joined && from === start));
    },
    /** The route ended: the dot goes back to the raw fix. */
    reset: () => ((walk = null), (s = null), h.pin(null)),
  };
}
