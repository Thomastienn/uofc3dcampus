// Which buildings are joined indoors, and the ways between them (the Indoor links map mode): the pieces of the walking graph one can
// walk both ways with nothing outdoors, no card door and no way into a closed building. Pure (no DOM, no three.js) so it can be tested.
import { Heap } from "../alt.ts";
import type { Prices } from "../nav.ts";

/** groups: the buildings joined to each other, the largest group first. ways: the walks that join them, as pairs of node indexes. */
export interface Joined { groups: string[][]; ways: [number, number][] }

/** p: from a start outdoors, as a room's own door is open to a walk that starts in it. shut: whether building b is closed. */
export function joined({ g, w, nodes, into, locked, outdoor }: Prices, shut: (b: string) => boolean): Joined {
  const building = (v: number) => nodes[v].id.split("/")[0];
  const free = new Uint8Array(g.id.length / 2); // per edge: in how many of its two directions it can be walked
  for (let k = 0; k < g.id.length; k++) if (w[k] < Infinity && !outdoor(k) && !locked(k) && !(into(k) && shut(into(k)))) free[g.id[k]]++;

  const done = new Uint8Array(g.n), prev = new Int32Array(g.n).fill(-1), cost = new Float64Array(g.n).fill(Infinity);
  const groups: string[][] = [], ways: Joined["ways"] = [], drawn = new Set<number>();
  /** The way back from node v to where its search started, up to what is drawn. */
  const draw = (v: number) => {
    for (; prev[v] >= 0 && !drawn.has(v); v = prev[v]) drawn.add(v), ways.push([prev[v], v]);
  };
  /** The shortest walks from one end of a link to everything it is joined to; drawn: those to the first link met between each two buildings. */
  const search = (from: number) => {
    const heap = new Heap(), all = new Set<string>(), links = new Map<string, { cost: number; ends: [number, number] }>();
    cost[from] = 0;
    heap.push(0, from);
    while (heap.size) {
      const u = heap.pop();
      if (done[u]) continue;
      done[u] = 1, all.add(building(u));
      for (let k = g.start[u]; k < g.start[u + 1]; k++) {
        const v = g.to[k], c = cost[u] + w[k];
        if (free[g.id[k]] < 2) continue;
        if (building(u) !== building(v)) {
          const pair = [building(u), building(v)].sort().join();
          if (c < (links.get(pair)?.cost ?? Infinity)) links.set(pair, { cost: c, ends: [u, v] });
        }
        if (c < cost[v]) (cost[v] = c), (prev[v] = u), heap.push(c, v);
      }
    }
    groups.push([...all].sort());
    for (const { ends } of links.values()) {
      if (prev[ends[1]] !== ends[0]) ways.push(ends);
      ends.forEach(draw);
    }
  };
  for (let u = 0; u < g.n; u++)
    for (let k = g.start[u]; k < g.start[u + 1] && !done[u]; k++) if (free[g.id[k]] === 2 && building(u) !== building(g.to[k])) search(u);
  return { groups: groups.sort((a, b) => b.length - a.length), ways };
}
