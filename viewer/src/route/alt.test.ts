import assert from "node:assert/strict";
import { test } from "node:test";
import { graph, landmarks, route } from "./alt.ts";

let seed = 1;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

test("ALT matches Floyd-Warshall on random graphs, including disconnected ones and zero weights", () => {
  for (let trial = 0; trial < 20; trial++) {
    const n = 40;
    const edges: [number, number, number][] = [];
    // two clusters, linked only on even trials
    for (let i = 0; i < 90; i++) {
      const side = i % 2 ? n / 2 : 0, a = side + Math.floor(rnd() * n / 2), b = side + Math.floor(rnd() * n / 2);
      edges.push([a, b, rnd() < 0.1 ? 0 : Math.fround(rnd() * 10)]);
    }
    if (trial % 2 === 0) edges.push([0, n - 1, 5]);
    const ref = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [a, b, c] of edges) ref[a][b] = ref[b][a] = Math.min(ref[a][b], c);
    for (let m = 0; m < n; m++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ref[i][j] = Math.min(ref[i][j], ref[i][m] + ref[m][j]);

    const g = graph(n, edges), lm = landmarks(g, 4);
    for (let s = 0; s < n; s++) for (let t = 0; t < n; t++) {
      const r = route(g, lm, s, t);
      if (ref[s][t] === Infinity) { assert.equal(r, null, `${s}->${t} should be unreachable`); continue; }
      assert.ok(r, `${s}->${t} should be reachable`);
      assert.ok(Math.abs(r.cost - ref[s][t]) < 1e-4, `${s}->${t}: ${r.cost} vs ${ref[s][t]}`);
      assert.equal(r.path[0], s);
      assert.equal(r.path.at(-1), t);
      assert.equal(r.edges.length, r.path.length - 1);
      r.edges.forEach((e, i) => assert.deepEqual([edges[e][0], edges[e][1]].sort(), [r.path[i], r.path[i + 1]].sort(), "edge i joins path nodes i, i + 1"));
      const walked = r.edges.reduce((sum, e) => sum + edges[e][2], 0);
      assert.ok(Math.abs(walked - r.cost) < 1e-4, "edge weights add up to the cost");
    }
  }
});

test("landmarks make the search explore fewer nodes than Dijkstra", () => {
  // 60x60 grid with random weights, a stand-in for one floor's walk graph
  const W = 60, id = (x: number, y: number) => y * W + x, edges: [number, number, number][] = [];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (x + 1 < W) edges.push([id(x, y), id(x + 1, y), 1 + rnd()]);
    if (y + 1 < W) edges.push([id(x, y), id(x, y + 1), 1 + rnd()]);
  }
  const g = graph(W * W, edges), alt = landmarks(g, 16), none = landmarks(g, 0);
  let a = 0, d = 0;
  for (let q = 0; q < 50; q++) {
    const s = Math.floor(rnd() * g.n), t = Math.floor(rnd() * g.n);
    const ra = route(g, alt, s, t)!, rd = route(g, none, s, t)!;
    assert.ok(Math.abs(ra.cost - rd.cost) < 1e-4);
    a += ra.settled, d += rd.settled;
  }
  console.log("settled nodes over 50 queries:", { alt: a, dijkstra: d });
  assert.ok(a < d / 3, `ALT ${a} vs Dijkstra ${d}`);
});

test("rejects negative weights and unknown nodes", () => {
  assert.throws(() => graph(2, [[0, 1, -1]]));
  assert.throws(() => graph(2, [[0, 2, 1]]));
});
