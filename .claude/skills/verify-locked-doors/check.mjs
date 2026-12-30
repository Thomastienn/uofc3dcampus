// Is anyone ever sent through a card-locked door when a way without one exists? Every start and destination a user can pick,
// on the baked campus graph, with the prices viewer/src/route/nav.ts really uses. See SKILL.md for the argument and the limits.
// usage: node --experimental-test-module-mocks check.mjs [--all | --selftest] [--workers=N] [--shard=i/n]
import { mock } from "node:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const shared = (a) => { const s = new a.constructor(new SharedArrayBuffer(a.byteLength)); s.set(a); return s; };

/** Least cost from s to every node over slots priced w; `at`: s's own slots priced at `own` (the route's own room). */
function dijkstra(g, w, s, own) {
  const d = new Float64Array(g.n).fill(Infinity), K = [], V = [];
  const push = (k, v) => { let i = K.length; K.push(k), V.push(v); for (let p; i > 0 && K[(p = (i - 1) >> 1)] > k; i = p) K[i] = K[p], V[i] = V[p]; K[i] = k, V[i] = v; };
  const pop = () => { const top = V[0], k = K.pop(), v = V.pop(), n = K.length; if (!n) return top; let i = 0; for (let c; (c = 2 * i + 1) < n; i = c) { if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c], V[i] = V[c]; } K[i] = k, V[i] = v; return top; };
  d[s] = 0, push(0, s);
  while (K.length) {
    const x = K[0], u = pop();
    if (x > d[u]) continue;
    for (let e = g.start[u]; e < g.start[u + 1]; e++) { const c = x + (u === s ? own : w)[e], v = g.to[e]; if (c < d[v]) d[v] = c, push(c, v); }
  }
  return d;
}

/** Real breaks first, then by how much cheaper the card door is. */
const worse = (a, b) => b[4] - a[4] || b[3] - b[2] - (a[3] - a[2]);

/** Cost at t of a tree d; `own`: t's own slots priced at that. */
function arrive(g, d, t, own) {
  let m = d[t];
  if (own) for (let k = g.start[t]; k < g.start[t + 1]; k++) m = Math.min(m, d[g.to[k]] + own[g.rev[k]]);
  return m;
}

/** Breaks among `points` from points[j], points[j + step]...: how many, and the worst as [s, t, cost taken, cost of the way with no card door].
 *  `real`: between a start and a destination as users pick them; `suspects`: only as a stretch of a longer route.
 *  A room is tried as the route's own end (its doors at plain price) and, unless `ends`, as a room passed through. */
function breaks(g, pr, points, j, step, ends = false) {
  const worst = []; let far = 0, real = 0, suspects = 0;
  const roles = (v) => (!g.space[v] ? [false] : ends ? [true] : [true, false]);
  for (let z = j, s = points[z]; z < points.length; s = points[(z += step)]) for (const own of roles(s)) {
    const free = dijkstra(g, pr.free, s, own ? pr.freeGo : pr.free);
    const ways = [];
    for (const t of points) if (t !== s) for (const o of roles(t)) { const f = arrive(g, free, t, o && pr.freeOwn); if (f < Infinity) ways.push([t, o, f]), far = Math.max(far, f); }
    // a way through a card door costs at least pr.least: nothing to compare when every free way is cheaper
    if (!ways.some(([, , f]) => f > pr.least)) continue;
    const any = dijkstra(g, pr.w, s, own ? pr.go : pr.w);
    for (const [t, o, f] of ways) { const c = arrive(g, any, t, o && pr.own); if (c < f) {
      const whole = own === !!g.space[s] && o === !!g.space[t];
      whole ? real++ : suspects++, worst.push([s, t, c, f, +whole]);
    } }
    worst.sort(worse).splice(3);
  }
  return { worst, far, real, suspects };
}

if (!isMainThread) {
  parentPort.on("message", ({ pr, points, j, step }) => parentPort.postMessage(breaks(workerData, pr, points, j, step)));
} else await main();

async function main() {
  const root = new URL("../../../", import.meta.url), src = new URL("viewer/src/route/", root).href, dir = new URL("data/graph/", root);
  if (!existsSync(new URL("campus.json", dir))) { console.error("no data/graph: run viewer/scripts/dev-up.sh (links it) or python3 scripts/build_graph.py"); process.exit(2); }
  // the real finder hands its priced graph to route(): keep a copy on the way past
  const alt = await import(src + "alt.ts");
  let seen;
  mock.module(src + "alt.ts", { namedExports: { ...alt, route: (g, ...a) => ((seen = g), alt.route(g, ...a)) } });
  const { navigator, merge, OUTSIDE_MIN, LOCKED } = await import(src + "nav.ts");
  const { BEST, PRESETS, samePrefs, toK, ICY, fastestOutdoor } = await import(src + "prefs.ts"), { TUNES } = await import(src + "tune/prices.ts");
  const place = (n) => ({ id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] });

  /** What a check needs of one NavGraph: its shape, which slots need a card, the points that matter, and prices on Prefs. */
  function setup(nav) {
    const { nodes, edges } = nav, at = new Map(nodes.map((n, i) => [n.id, i])), ends = edges.map((e) => [at.get(e.from), at.get(e.to)]);
    const halls = nodes.filter((n) => n.kind === "corridor" || n.kind === "outdoor"), finders = new Map();
    const finder = (g, ice) => { const k = `${g === nav} ${ice}`; return finders.get(k) ?? finders.set(k, navigator(g, () => ice)).get(k); };
    const prices = (g, p, ice) => (finder(g, ice)(place(halls[0]), place(halls[1]), p), seen.w.slice()); // halls: no room's own price in it
    const open = { nodes, edges: edges.map(({ locked, ...e }) => e) };
    prices(nav, { ...BEST, rooms: 0 }, 1);
    const g = { n: seen.n, start: seen.start, to: seen.to, id: seen.id, rev: new Int32Array(seen.to.length), space: Uint8Array.from(nodes, (n) => +(n.kind === "space")) };
    const first = new Map();
    for (let k = 0; k < g.to.length; k++) { const q = first.get(g.id[k]); q === undefined ? first.set(g.id[k], k) : ((g.rev[k] = q), (g.rev[q] = k)); }
    // Which way needs a card, said here on its own from the data, not read off the prices: else a lost penalty would go unseen.
    // A door: both ways, but for the one a route starts behind (leave: only the route's own room, so only in the prices of one).
    // A building's exit: only going in, and never one that only lets people out (NavNode.out). A link: into a building whose every exit is locked, else both ways.
    const bld = (v) => nodes[v].id.split("/")[0], exit = (v) => nodes[v].kind === "exit", outside = (v) => nodes[v].floorId === "outdoor";
    const isExit = ends.map(([a, b]) => exit(a) !== exit(b) && bld(a) === bld(b) && !outside(a) && !outside(b)), shut = new Map();
    const out = ends.map(([a, b]) => nodes[a].out ?? nodes[b].out);
    ends.forEach(([a], i) => isExit[i] && !out[i] && shut.set(bld(a), (shut.get(bld(a)) ?? true) && !!edges[i].locked));
    const card = new Uint8Array(g.to.length), leave = new Uint8Array(g.to.length);
    for (let u = 0; u < g.n; u++) for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const i = g.id[k], v = g.to[k];
      if (edges[i].locked) card[k] = +(isExit[i] ? exit(u) : edges[i].kind !== "building_link" || !!shut.get(bld(v)) || !shut.get(bld(u))), leave[k] = +(!!g.space[u] && !!nodes[u].spaceId && !isExit[i] && edges[i].kind !== "building_link");
    }
    const legal = nodes.map((n) => n.kind === "space" || n.kind === "corridor" || n.kind === "outdoor"); // nav.ts resolve(): where a route can start or end
    return { nav, g, card, leave, legal, ends, points: gates({ g, card, leave, legal, edges, ends }), locked: edges.filter((e) => e.locked).length, find: (p, ice) => (s, t) => finder(nav, ice)(place(nodes[s]), place(nodes[t]), p),
      on(p, ice) {
        const w = prices(nav, p, ice), own = prices(nav, { ...p, rooms: 0 }, ice), bare = prices(open, p, ice);
        const pr = { w, own, free: w.map((x, k) => (card[k] ? Infinity : x)), freeOwn: own.map((x, k) => (card[k] ? Infinity : x)), least: Infinity };
        for (let k = 0; k < w.length; k++) if (card[k]) pr.least = Math.min(pr.least, w[k], own[k]);
        // out of the room a route starts in: its own locked door opens from inside. Its price is read off the graph with no locks: x - LOCKED is off
        // by up to 3 cm, as x is a 32-bit number
        const plain = prices(open, { ...p, rooms: 0 }, ice);
        pr.go = own.map((x, k) => (leave[k] ? plain[k] : x)), pr.freeGo = pr.go.map((x, k) => (card[k] && !leave[k] ? Infinity : x));
        pr.uncharged = w.reduce((n, x, k) => n + +(!!card[k] && x < Infinity && !(x > bare[k])), 0);
        return pr;
      } };
  }

  /** The points a break must show at, if there is any: those a user can pick, next to a card door that can be walked round (SKILL.md). */
  function gates({ g, card, leave, legal, edges, ends }) {
    const up = Int32Array.from({ length: g.n }, (_, i) => i), top = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
    ends.forEach(([a, b], i) => edges[i].locked || (up[top(a)] = top(b)));
    let live = ends.flatMap(([a, b], i) => (edges[i].locked ? [[a, b, top(a), top(b)]] : []));
    for (let n = -1; n !== live.length; ) { // a part with one door cannot be passed through: drop that door, and again
      n = live.length;
      const doors = new Map();
      for (const [, , x, y] of live) for (const r of [x, y]) doors.set(r, (doors.get(r) ?? 0) + 1);
      live = live.filter(([, , x, y]) => x === y || (doors.get(x) > 1 && doors.get(y) > 1));
    }
    const queue = [...new Set(live.flatMap(([a, b]) => [a, b]))], been = new Set(queue), out = [];
    for (const u of queue) { // grows: steps back over nodes nobody can pick (doors, exits, stairs, elevators), and into a room by its own
      // locked door: it opens from inside, so a route can start there, though none passes through a room with one door
      if (legal[u]) { out.push(u); continue; }
      for (let k = g.start[u]; k < g.start[u + 1]; k++) if ((!(card[k] && card[g.rev[k]]) || leave[g.rev[k]]) && !been.has(g.to[k])) been.add(g.to[k]), queue.push(g.to[k]);
    }
    return Int32Array.from(out);
  }

  /** The same graph without its dead ends (a node with one edge left, which no compared point is): no cheapest way between two
   *  points enters one. `slots`: the old slot of each new one; `points`: their new numbers. */
  function trim(g, points) {
    const must = new Uint8Array(g.n), deg = new Int32Array(g.n), keep = new Uint8Array(g.n).fill(1), dead = [];
    for (const p of points) must[p] = 1;
    for (let v = 0; v < g.n; v++) if ((deg[v] = g.start[v + 1] - g.start[v]) < 2 && !must[v]) dead.push(v);
    for (const v of dead) { // grows
      keep[v] = 0;
      for (let k = g.start[v]; k < g.start[v + 1]; k++) { const u = g.to[k]; if (keep[u] && --deg[u] === 1 && !must[u]) dead.push(u); }
    }
    const num = new Int32Array(g.n).fill(-1), start = [0], slots = [], where = new Int32Array(g.to.length);
    let n = 0;
    for (let v = 0; v < g.n; v++) if (keep[v]) num[v] = n++;
    for (let v = 0; v < g.n; v++) if (keep[v]) { for (let k = g.start[v]; k < g.start[v + 1]; k++) if (keep[g.to[k]]) (where[k] = slots.length), slots.push(k); start.push(slots.length); }
    return { slots, points: points.map((p) => num[p]), old: Int32Array.from(keep.keys()).filter((v) => keep[v]),
      g: { n, start: Uint32Array.from(start), to: Uint32Array.from(slots, (k) => num[g.to[k]]), rev: Int32Array.from(slots, (k) => where[g.rev[k]]), space: Uint8Array.from(g.space).filter((_, v) => keep[v]) } };
  }
  const cut = (pr, slots) => Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, typeof v === "number" ? v : shared(Float32Array.from(slots, (i) => v[i]))]));

  const graphs = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "inputs.json");
  const load = (fs) => merge(fs.map((f) => JSON.parse(readFileSync(new URL(f, dir)))));

  if (process.argv.includes("--selftest")) {
    // The short cut (gates) against every pair, on small graphs, with the penalty planted low: both must say "break" or both "none".
    let bad = 0, broke = 0, clean = 0;
    for (const f of ["AB.json", "CHD.json", "OVC.json", "RT.json", "MTH.json"].filter((x) => graphs.includes(x))) {
      const c = setup(load([f])), all = Int32Array.from(c.legal.flatMap((l, i) => (l ? [i] : [])));
      for (const rooms of [0, Infinity]) for (const penalty of [0, 5, 60, 1000, null]) {
        const pr = c.on({ ...BEST, rooms }, 1);
        if (penalty !== null) { for (const w of [pr.w, pr.own, pr.go]) for (let k = 0; k < w.length; k++) if (c.card[k] && !(w === pr.go && c.leave[k])) w[k] += penalty - LOCKED; pr.least = 0; }
        const every = breaks(c.g, pr, all, 0, 1, true).real, small = trim(c.g, c.points), cutShort = breaks(small.g, cut(pr, small.slots), small.points, 0, 1), short = cutShort.real + cutShort.suspects;
        every ? broke++ : clean++;
        const ok = !(every && !short); // a break missed is an error; a suspect that is none only costs a look
        if (!ok) bad++;
        console.log(ok ? "ok  " : "MISS", f, `rooms=${rooms} penalty=${penalty ?? "real"}: every pair ${every}, short cut ${short} (${all.length} and ${c.points.length} points)`);
      }
    }
    console.log(bad || !broke || !clean ? "SELFTEST FAILED" : `selftest passed: ${broke} graphs with breaks, ${clean} without, none missed`);
    process.exit(bad || !broke || !clean ? 1 : 0);
  }

  const c = setup(load(graphs)), { nodes } = c.nav, N = Infinity, cold = toK(1), hard = toK(1);
  const presets = PRESETS.map((p) => p.prefs).filter((p, i, a) => a.findIndex((q) => samePrefs({ ...q, outdoor: p.outdoor }, p)) === i); // but for outdoor
  const preset = (o, ice) => presets.map((p) => [{ ...p, outdoor: o }, ice]), all = Object.fromEntries(TUNES.map((k) => [k, N])); // all: every fine tune on Never
  const [shard, shards] =(process.argv.find((a) => a.startsWith("--shard="))?.slice(8) ?? "1/1").split("/").map(Number);
  const list = (process.argv.includes("--all")
    ? [...Array.from({ length: 21 }, (_, i) => toK(i / 20)).flatMap((o) => [...preset(o, 1), ...preset(o, ICY)]), ...preset(fastestOutdoor({ icy: true }), 1)] // every preset in every weather
    : [...preset(0, 1), ...preset(cold, ICY), [{ ...BEST, outdoor: N, stairs: hard }, 1], [{ ...BEST, outdoor: OUTSIDE_MIN - 1, stairs: hard }, 1], [{ ...BEST, outdoor: hard, stairs: hard, rooms: 0 }, ICY], [{ ...BEST, rooms: 0 }, 1],
      [{ ...all, outdoor: hard, stairs: hard, rooms: N }, ICY], [{ ...BEST, unproven: toK(-1.05), roads: toK(-1.05) }, 1]]).filter((_, i) => i % shards === shard - 1); // the presets in the mildest and worst weather, and corners of the sliders
  const step = +(process.argv.find((a) => a.startsWith("--workers="))?.slice(10) ?? Math.max(1, availableParallelism() >> 1));
  if (!c.locked || !c.points.length) { console.log("FAIL no locked door in the data: nothing was checked"); process.exit(1); }
  if (!list.length) { console.log("FAIL no setting in this shard: nothing was checked"); process.exit(1); }
  const g = c.g, small = trim(g, c.points), sent = Object.fromEntries(Object.entries(small.g).map(([k, v]) => [k, typeof v === "number" ? v : shared(v)]));
  console.log(`${nodes.length} nodes, ${c.locked} locked edges, ${c.points.length} points to compare on ${small.g.n} nodes, ${list.length} settings, ${step} workers`);
  const workers = Array.from({ length: step }, () => new Worker(new URL(import.meta.url), { workerData: sent, execArgv: process.execArgv }));
  const points = shared(small.points), say = (x) => (x === N ? "never" : +x.toFixed(2));
  let failed = 0, seed = 7;
  const pick = () => c.points[(seed = (seed * 48271) % 2147483647) % c.points.length];
  for (const [p, ice] of list) {
    const t0 = performance.now(), raw = c.on(p, ice), pr = cut(raw, small.slots);
    const parts = await Promise.all(workers.map((w, j) => new Promise((yes, no) => { w.once("message", yes), w.once("error", no), w.postMessage({ pr, points, j, step }); })));
    const worst = parts.flatMap((x) => x.worst.map(([a, b, ...y]) => [small.old[a], small.old[b], ...y])), sum = (k) => parts.reduce((n, x) => n + x[k], 0), real = sum("real"), suspects = sum("suspects"), far = Math.max(...parts.map((x) => x.far)), find = c.find(p, ice);
    // the finder itself, not only its prices: same cost as here, and no card door where a way without one exists
    let odd = 0;
    for (let i = 0; i < 25; i++) {
      const s = pick(), t = pick();
      if (s === t) continue;
      const own = (v, o) => (g.space[v] ? o : undefined), r = find(s, t);
      const cost = arrive(g, dijkstra(g, raw.w, s, own(s, raw.go) ?? raw.w), t, own(t, raw.own)), free = arrive(g, dijkstra(g, raw.free, s, own(s, raw.freeGo) ?? raw.free), t, own(t, raw.freeOwn));
      if (Math.abs((r?.cost ?? N) - cost) > 1e-3 || (cost === N) !== !r || (r?.locked.length && free < N && free <= cost)) odd++, console.log("  finder differs", nodes[s].id, nodes[t].id, r?.cost, cost, free);
    }
    const bad = real || suspects || odd || raw.uncharged;
    if (bad) failed++;
    console.log(bad ? "FAIL" : "ok  ", `outdoor=${say(p.outdoor)} stairs=${say(p.stairs)} rooms=${say(p.rooms)}${TUNES.filter((k) => p[k]).map((k) => ` ${k}=${say(p[k])}`).join("")} ice=${say(ice)}: ${real} breaks, ${suspects} suspects, ${raw.uncharged} card doors not charged, longest way round ${Math.round(far)}, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
    for (const [s, t, cost, free, whole] of worst.sort(worse).slice(0, 3)) {
      const r = find(s, t);
      console.log(`  ${whole ? "" : "suspect, "}${nodes[s].id} to ${nodes[t].id}: takes ${r?.locked.map((n) => n.id).join(", ") || "no card door as a whole route"} at ${Math.round(cost)}, a way without a card costs ${Math.round(free)}`);
    }
  }
  console.log(failed ? `FAILED on ${failed} of ${list.length} settings` : `PASSED: no route goes through a card door when a way without one exists, on ${list.length} settings`);
  process.exit(failed ? 1 : 0);
}
