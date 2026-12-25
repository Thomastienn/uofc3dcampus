// The walking network of one storey as a sign maker needs it: from a spot, which ways lead off and what lies nearest along each.
import type { NavGraph, Point } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { Heap } from "../../../route/alt.ts";

export type Kind = "room" | "stair" | "elevator" | "washroom" | "exit" | "link";
/** Something a sign can point to. `text`: a room's number or the next building's name, else "". */
export interface Place { kind: Kind; text: string }
/** A way to the next building: `inner` is the corridor point it leaves from, `at` its opening. */
export interface Link { name: string; at: { x: number; z: number }; inner: { x: number; z: number } }
/** What lies one way from a spot. `toward`: a point a few metres that way; `length`: metres of corridor it goes on, 0 for a door right here. */
export interface Branch { toward: Point; length: number; places: { place: Place; d: number }[] }

/** A node of the graph. `hall`: one walks here; `door`: how wide a door is and which way it faces, as the graph has it. */
interface Spot { at: Point; hall: boolean; door?: { w: number; rot?: number }; locked: boolean; place?: Place; next: [number, number][] }
export type Ways = ReturnType<typeof walkways>;

/** Shafts and service spaces: a number with a V or U behind it. */
const SERVICE = /\d[UV]$/;
const THROUGH = 1000; // m added for leaving a room again: a way through a room only counts for the rooms behind it
const NEAR = 6; // m of a way that tell where it heads

export function walkways(f: Pick<BuiltFloor, "id" | "rooms">, graph: NavGraph, links: Link[] = []) {
  const nodes = graph.nodes.filter((n) => n.floorId === f.id);
  const rooms = new Map(f.rooms.map((r) => [r[3], r]));
  // An open floor drawn as one unnumbered space is itself the corridor.
  const open = !nodes.some((n) => n.kind === "corridor");
  const spots: Spot[] = nodes.map((n) => {
    const room = rooms.get(n.id), at: Point = [n.point[0], n.point[1]];
    const place = ((): Place | undefined => {
      if (n.kind === "stair" || n.kind === "elevator") return { kind: n.kind, text: "" };
      if (n.kind === "exit") return n.out === "emergency" ? undefined : { kind: "exit", text: "" };
      if (n.kind !== "space" || !room) return;
      if (room[4]) return { kind: "washroom", text: "" };
      return SERVICE.test(room[0]) ? undefined : { kind: "room", text: room[0] };
    })();
    return { at, place, hall: n.kind === "corridor" || open && n.kind === "space" && !room, door: n.kind === "door" ? { w: n.w ?? 1, rot: n.rot } : undefined, locked: false, next: [] };
  });
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  for (const e of graph.edges) {
    const a = index.get(e.from), b = index.get(e.to);
    if (e.kind !== "walk" || a === undefined || b === undefined) continue;
    spots[a].next.push([b, e.meters]);
    spots[b].next.push([a, e.meters]);
    if (e.locked) for (const i of [a, b]) spots[i].locked ||= !!spots[i].door;
  }
  for (const { name, at, inner } of links) {
    const from = spots.findIndex((s) => Math.hypot(s.at[0] - inner.x, s.at[1] - inner.z) < 0.02);
    if (from < 0) continue;
    const meters = Math.hypot(at.x - inner.x, at.z - inner.z);
    spots[from].next.push([spots.length, meters]);
    spots.push({ at: [at.x, at.z], hall: false, locked: false, place: { kind: "link", text: name }, next: [] });
  }

  /** The corridor spots one can walk on to from a corridor spot, straight or through an unlocked door. */
  const onward = (i: number) => spots[i].next.filter(([j]) =>
    spots[j].hall || spots[j].door && !spots[j].locked && spots[j].next.some(([k]) => k !== i && spots[k].hall)).map(([j]) => j);

  /** The doors across a corridor, each with the corridor spots before and behind it. The path runs through most; one beside it, as of a pair, hangs off the nearest spot alone. */
  function gates() {
    return spots.flatMap(({ door, locked, at: [x, z], next }) => {
      if (!door || locked || !next.length || next.some(([j]) => !spots[j].hall)) return [];
      if (next.length === 2) return [{ at: [x, z] as Point, a: next[0][0], b: next[1][0] }];
      if (door.rot === undefined) return [];
      const c = Math.cos(door.rot), s = Math.sin(door.rot), near = [next[0][0], ...spots[next[0][0]].next.map(([j]) => j).filter((j) => spots[j].hall)];
      const off = (i: number) => (spots[i].at[0] - x) * s + (spots[i].at[1] - z) * c, along = (i: number) => (spots[i].at[0] - x) * c - (spots[i].at[1] - z) * s;
      for (const a of near) for (const [b] of spots[a].next) if (spots[b].hall && off(a) < 0 && off(b) > 0) {
        const t = off(a) / (off(a) - off(b));
        if (Math.abs(along(a) + t * (along(b) - along(a))) < door.w / 2) return [{ at: [x, z] as Point, a, b }];
      }
      return [];
    });
  }

  /** The ways off a spot, or off a few that make one crossing. Everything is on the way that reaches it in the fewest metres;
   *  no way leads through a locked door except to the rooms right behind it, nor through a room except to the rooms behind that. */
  function branches(from: number[]): Branch[] {
    const d = new Float64Array(spots.length).fill(Infinity), via = new Int32Array(spots.length).fill(-1), seen = new Uint8Array(spots.length), done: number[] = [];
    const heap = new Heap();
    for (const i of from) d[i] = 0, heap.push(0, i);
    while (heap.size) {
      const u = heap.pop();
      if (seen[u]) continue;
      seen[u] = 1;
      done.push(u);
      const s = spots[u], leave = d[u] + (s.hall || s.door || !d[u] ? 0 : THROUGH);
      for (const [v, meters] of s.next) {
        if (leave >= THROUGH && spots[v].hall || s.locked && spots[v].place?.kind !== "room" || !(leave + meters < d[v])) continue;
        d[v] = leave + meters;
        via[v] = d[u] ? via[u] : v;
        heap.push(d[v], v);
      }
    }
    const ways = new Map<number, number[]>();
    for (const i of done) if (d[i]) {
      if (!ways.has(via[i])) ways.set(via[i], []);
      ways.get(via[i])!.push(i);
    }
    return [...ways].map(([first, all]) => {
      const halls = all.filter((i) => spots[i].hall), near = halls.filter((i) => d[i] <= NEAR);
      const lead = near.length ? near : [first];
      return {
        toward: [0, 1].map((k) => lead.reduce((sum, i) => sum + spots[i].at[k], 0) / lead.length) as Point,
        length: halls.reduce((far, i) => Math.max(far, d[i]), 0),
        places: all.flatMap((i) => {
          const { place } = spots[i];
          return place && (place.kind === "room" || d[i] < THROUGH) ? [{ place, d: d[i] }] : [];
        }),
      };
    });
  }
  return { spots, onward, gates, branches, rooms: spots.flatMap((s) => s.place?.kind === "room" ? [s.place.text] : []) };
}
