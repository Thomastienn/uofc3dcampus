// ALT shortest paths (A*, Landmarks, Triangle inequality). Exact like Dijkstra, but a precomputed
// table of distances to a few landmark nodes gives A* a lower bound that knows about walls, floors
// and stairs, so it explores far fewer nodes than with straight-line distance.
// Graph: undirected, non-negative weights, CSR typed arrays (compact enough for ~200k nodes on a phone).
import { atOnce, type Steps } from "../paced.ts";

/** id[slot] = index of the input edge an adjacency slot came from. */
export interface Graph { n: number; start: Uint32Array; to: Uint32Array; w: Float32Array; id: Uint32Array }
/** dist[i * n + v] = shortest distance from landmark node[i] to v (Infinity if unreachable). */
export interface Landmarks { k: number; node: Uint32Array; dist: Float32Array }

/** Undirected graph with nodes 0..n-1 from [a, b, weight] edges. */
export function graph(n: number, edges: [number, number, number][]): Graph {
  const start = new Uint32Array(n + 1);
  for (const [a, b, c] of edges) {
    if (!(a >= 0 && a < n && b >= 0 && b < n && c >= 0)) throw new Error(`bad edge ${a}-${b} (${c})`);
    start[a + 1]++, start[b + 1]++;
  }
  for (let v = 0; v < n; v++) start[v + 1] += start[v];
  const fill = start.slice(0, n), to = new Uint32Array(start[n]), w = new Float32Array(start[n]), id = new Uint32Array(start[n]);
  edges.forEach(([a, b, c], i) => {
    to[fill[a]] = b, w[fill[a]] = c, id[fill[a]++] = i;
    to[fill[b]] = a, w[fill[b]] = c, id[fill[b]++] = i;
  });
  return { n, start, to, w, id };
}

/** Min-heap of (key, node). No decrease-key: stale entries are skipped when popped. */
export class Heap {
  key: number[] = [];
  node: number[] = [];
  get size() { return this.key.length; }
  push(k: number, v: number) {
    let i = this.key.length;
    this.key.push(k), this.node.push(v);
    for (let p; i > 0 && this.key[(p = (i - 1) >> 1)] > k; i = p) this.key[i] = this.key[p], this.node[i] = this.node[p];
    this.key[i] = k, this.node[i] = v;
  }
  pop(): number {
    const top = this.node[0], k = this.key.pop()!, v = this.node.pop()!, n = this.key.length;
    if (!n) return top;
    let i = 0;
    for (let c; (c = 2 * i + 1) < n; i = c) {
      if (c + 1 < n && this.key[c + 1] < this.key[c]) c++;
      if (this.key[c] >= k) break;
      this.key[i] = this.key[c], this.node[i] = this.node[c];
    }
    this.key[i] = k, this.node[i] = v;
    return top;
  }
}

function dijkstra(g: Graph, src: number, dist: Float64Array) {
  dist.fill(Infinity);
  dist[src] = 0;
  const heap = new Heap();
  heap.push(0, src);
  while (heap.size) {
    const d = heap.key[0], u = heap.pop();
    if (d > dist[u]) continue;
    for (let e = g.start[u]; e < g.start[u + 1]; e++) {
      const v = g.to[e], c = d + g.w[e];
      if (c < dist[v]) dist[v] = c, heap.push(c, v);
    }
  }
}

/** Pick k landmarks farthest-first (each one is the node farthest from those already picked) and
 *  store their distances to every node: k Dijkstra runs, a step each, k * n * 4 bytes. Bake it, or run it at load. */
export function* landmarkSteps(g: Graph, k = 16): Steps<Landmarks> {
  k = Math.min(k, g.n);
  const node = new Uint32Array(k), dist = new Float32Array(k * g.n);
  const d = new Float64Array(g.n), near = new Float64Array(g.n).fill(Infinity);
  const farthest = (a: Float64Array, finite: boolean) => {
    let best = 0;
    for (let v = 1; v < g.n; v++) if (a[v] > a[best] && (!finite || a[v] < Infinity)) best = v;
    return best;
  };
  if (k) dijkstra(g, 0, d);
  // Infinity in `near` = a component with no landmark yet, so every component gets one if k allows
  for (let i = 0, next = farthest(d, true); i < k; i++, next = farthest(near, false)) {
    node[i] = next;
    dijkstra(g, next, d);
    dist.set(d, i * g.n);
    for (let v = 0; v < g.n; v++) near[v] = Math.min(near[v], d[v]);
    yield;
  }
  return { k, node, dist };
}
export const landmarks = (g: Graph, k?: number) => atOnce(landmarkSteps(g, k));

/** Shortest path s -> t, or null if unreachable: its nodes and the input edges walked. `settled` = nodes explored (for benchmarking).
 *  Landmarks with k = 0 give plain Dijkstra. Removing edges or raising weights after landmarks()
 *  keeps results exact (bounds stay lower bounds); adding edges or lowering weights needs new landmarks. */
export function route(g: Graph, lm: Landmarks, s: number, t: number): { cost: number; path: number[]; edges: number[]; settled: number } | null {
  const { n } = g, { k, dist } = lm;
  // triangle inequality: |d(L,t) - d(L,v)| <= d(v,t) for every landmark L. Inf - Inf = NaN is skipped
  // by the `>`; a single Inf means v and t are in different components. Float32 rounding can overstate
  // the bound by ~1e-7 of the distances, so a route may be that much longer than optimal: negligible.
  // One that cannot reach t says nothing of the nodes joined to t, the only ones that lead there: on campus that is 15 of the 16,
  // each in a piece of a few rooms the plans join to nothing.
  const from = Array.from({ length: k }, (_, i) => i * n).filter((at) => dist[at + t] < Infinity), far = from.map((at) => dist[at + t]);
  const h = (v: number) => {
    let b = 0;
    for (let i = 0; i < from.length; i++) {
      const x = Math.abs(far[i] - dist[from[i] + v]);
      if (x > b) b = x;
    }
    return b;
  };
  const gs = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), via = new Int32Array(n), done = new Uint8Array(n);
  const heap = new Heap();
  gs[s] = 0;
  if (h(s) < Infinity) heap.push(h(s), s);
  let settled = 0;
  while (heap.size) {
    const u = heap.pop();
    if (done[u]) continue;
    done[u] = 1, settled++;
    if (u === t) {
      const path = [t], edges: number[] = [];
      for (let v = t; v !== s; v = prev[v]) path.push(prev[v]), edges.push(g.id[via[v]]);
      return { cost: gs[t], path: path.reverse(), edges: edges.reverse(), settled };
    }
    for (let e = g.start[u]; e < g.start[u + 1]; e++) {
      const v = g.to[e], c = gs[u] + g.w[e];
      if (c < gs[v] && !done[v]) {
        gs[v] = c, prev[v] = u, via[v] = e;
        const hv = h(v);
        if (hv < Infinity) heap.push(c + hv, v);
      }
    }
  }
  return null;
}
