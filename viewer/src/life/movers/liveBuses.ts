// Calgary Transit's buses on the map as they run right now (transit/live.ts), for buses.ts to draw in place of the simulated ones:
// each on its GTFS shape where its predicted stop times put it (transit/along.ts), its GPS fix eased in, in the kerb lane of its route.
import { project } from "../../map/ground/osmGround.ts";
import { at, drift, eased, hold, motion, type Motion, type Shape } from "../../transit/along.ts";
import { transit } from "../../transit/live.ts";
import type { LiveTrip, Transit } from "../../transit/read.ts";
import { busLane, type BusLine } from "./lines.ts";
import { path, type Path } from "./path.ts";
import { busKind } from "./timetable.ts";

/** What data/transit/campus.json holds of use here (scripts/fetch_transit.py). */
export interface Campus { shapes: Record<string, { pts: number[]; stops: Record<string, number[]> }>; signs: [number: string, headsign: string][] }
/** One bus to draw: at arc s of p, off m right of it, its kind (models/_vehicles/buses.json) and its sign, an index into signs. */
export interface Placed { p: Path; off: number; s: number; kind: string; sign: number }

/** The map calls route 303, MAX Orange, "MO" (lines.ts BusLine), and its sign says the name itself (signs.ts signText). */
const ref = (route: string) => (route === "303" ? "MO" : route);
export const signOf = ([route, headsign]: Campus["signs"][number]): [string, string] => [ref(route), headsign.replace(/^MAX ORANGE /, "")];

export function liveBuses(campus: Campus, lines: BusLine[]) {
  const shapes: Record<string, Shape> = {};
  const on = new Map<string, { trip: LiveTrip; m: Motion; off: number; kind: string; sign: number; shift: number; target: number }>();
  let seen: Transit | undefined, t = 0, movedAt = 0;
  function bus(trip: LiveTrip, m: Motion, target: number) {
    const r = ref(trip.route), l = lines.find((l) => l.ref === r) ?? lines[0];
    // a vehicle keeps its kind: its fleet number spread over the route's mix
    return { trip, m, target, shift: target, off: busLane(l.hw, l.w), kind: busKind(r, (Number(trip.vehicle ?? trip.id) * 0.618034) % 1 || 0),
      sign: campus.signs.findIndex(([n, to]) => n === trip.route && to === trip.headsign) };
  }
  function take(d: Transit) {
    const fixed = d.feeds.vehicles, ids = new Set<string>();
    for (const trip of d.trips) {
      const c = campus.shapes[trip.shape];
      // a bus says where it is, or with that feed down its stops say when it comes; a trip neither tells of may not be running
      if (!c || !(fixed ? trip.fix : trip.stops.some((s) => s[3] !== null))) continue;
      const m = motion((shapes[trip.shape] ??= { p: path(c.pts), stops: c.stops }), trip), [x, z] = trip.fix ? project(trip.fix) : [0, 0];
      const b = bus(trip, m, fixed && trip.fix ? drift(m, x, z, fixed) : 0), was = on.get(trip.id);
      if (b.sign < 0) continue; // the Worker has a newer timetable than this page: no bus, not another route's sign
      ids.add(trip.id);
      if (was) b.shift = hold(m, at(was.m, t + was.shift), t, was.shift);
      on.set(trip.id, b);
    }
    for (const id of on.keys()) if (!ids.has(id)) on.delete(id);
  }
  /** The buses to draw, [] while the first answer is on its way, null when there is none to go by (the simulated ones run).
   *  moving: this frame moves the scene. Where none does (low quality, reduced motion) they move only with a new answer, straight
   *  to their place. */
  return (moving: boolean): Placed[] | null => {
    const d = transit.get();
    if (!d) return on.clear(), (seen = undefined), d === null ? null : [];
    const now = Date.now() / 1000, dt = Math.max(0, now - t), fresh = d !== seen;
    if (moving) movedAt = now;
    const still = now - movedAt > 1; // a moving scene draws frames between its moves too
    if (fresh) take(d), (seen = d);
    if (fresh || !still) t = now;
    const out: Placed[] = [];
    for (const b of on.values()) {
      b.shift = still ? b.target : eased(b.shift, b.target, dt);
      const halts = b.m.halts, c = t + b.shift;
      if (c >= halts[0].arr && c <= halts[halts.length - 1].dep) out.push({ p: b.m.shape.p, off: b.off, s: at(b.m, c), kind: b.kind, sign: b.sign });
    }
    return out;
  };
}
