// Calgary Transit buses on their real routes (lines.ts, from OpenStreetMap): each direction one way in its kerb lane, halting at
// its stops, a bus sent every timetable.ts headway by the clock, each one a model by the fleet's real mix (timetable.ts busKind);
// in and out at the map's edge or the route's end. While Calgary Transit's feed says where its buses are now, those are drawn
// instead, all of them (liveBuses.ts): never a live and a simulated bus together.
import * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { tierUrl } from "../../quality";
import type { Stage } from "../../stage";
import type { ModelManifest } from "../../../../schema/model";
import { transit } from "../../transit/live";
import { sceneDate } from "../clock";
import { busLane, mapLines } from "./lines";
import { liveBuses, signOf, type Campus } from "./liveBuses";
import { fleet, glbMesh, movers } from "./movers";
import { lane, path, schedule, type Path } from "./path";
import { busSigns, signMaterial, signRow, signText, type Panel, type SignText } from "./signs";
import { busiest, busKind, headway } from "./timetable";

/** m/s by highway class (a bus cruises a little under the cars), m/s², s at each stop. */
const SPEED: Record<string, number> = { trunk: 16, primary: 14, secondary: 13, tertiary: 11, unclassified: 8 };
const A = 1.2, DWELL = 18;
const DIR = "/models/_vehicles/";
/** models/_vehicles/buses.json (build_bus.py): each bus kind's sign panels; the artic's two sections (front origin on its middle axle,
 *  rear on the joint) and where its axles and joint sit, m ahead of the whole bus's centre. */
interface Buses { kinds: Record<string, { signs: Panel[] }>; artic: { front: string; rear: string; ahead: number; mid: number; joint: number; behind: number } }
/** Kinds with full-colour signs, white text (the Nova LFS CNG); the rest amber. */
const WHITE = new Set(["bus_nova_cng"]);

/** A bus line's run: path, schedule, lane offset; next: when its next bus sets off (scene s), every: s between them (0: none);
 *  sent: buses sent so far, for each one's kind; sign: its label in the signs' atlas. */
interface Run { ref: string; p: Path; at: (t: number) => number; time: number; off: number; next: number; every: number; sent: number; sign: number }

export function buses(st: Stage) {
  let asked = false, cfg: Buses | undefined, kinds: string[] = [], tiers = new Set<string>();
  let ims: THREE.InstancedMesh[] = [], signs: ReturnType<typeof busSigns>[] = [];
  let live: ReturnType<typeof liveBuses> | undefined, liveSigns: number[] = [], leave: (() => void) | undefined;
  const runs: Run[] = [], out: { r: number; t0: number; k: number }[] = []; // buses on the road: run index, when it set off, kind
  const m = new THREE.Matrix4(), o = [0, 0, 0, 0], f = [0, 0, 0, 0], b = [0, 0, 0, 0];
  const tick = () => {
    const d = sceneDate(location.search);
    for (const r of runs) r.every = headway(r.ref, d);
  };
  setInterval(tick, 60e3);
  /** The run's kerb-lane point at arc s (o: x, z, dx, dz), carried on straight past either end (an artic's axles overhang them). */
  const along = (r: Pick<Run, "p" | "off">, s: number, q: number[]) => {
    const c = Math.max(0, Math.min(r.p.len, s));
    lane(r.p, c, r.off, q);
    q[0] += q[2] * (s - c), q[1] += q[3] * (s - c);
    return q;
  };
  /** Kind k's next instance at x, z heading dx, dz (a propkit vehicle's front is local +z), its sign showing atlas row. */
  const put = (k: number, x: number, z: number, dx: number, dz: number, row: number) => {
    m.makeRotationY(Math.atan2(dx, dz)).setPosition(x, st.y(x, z) + MAP_KINDS.road.y, z);
    const i = ims[k].count++;
    ims[k].setMatrixAt(i, m);
    signs[k].place(i, m, row);
  };
  /** A bus of kind k at arc s of r, showing label sign. */
  const draw = (r: Pick<Run, "p" | "off">, s: number, k: number, sign: number, art: Buses["artic"]) => {
    const front = kinds.indexOf(art.front), row = signRow(sign, +WHITE.has(kinds[k]));
    if (k < 0 || ims[k].count >= ims[k].instanceMatrix.count) return; // a kind buses.json lacks; full
    if (k !== front) {
      along(r, s, o);
      put(k, o[0], o[1], o[2], o[3], row);
      return;
    }
    // the artic: front section from its front axle to its middle axle, the rear one from the joint back to its rear axle
    along(r, s + art.ahead, f), along(r, s + art.mid, o), along(r, s + art.behind, b);
    let dx = f[0] - o[0], dz = f[1] - o[1], l = Math.hypot(dx, dz) || 1;
    put(front, o[0], o[1], dx, dz, row);
    const jx = o[0] + (dx / l) * (art.joint - art.mid), jz = o[1] + (dz / l) * (art.joint - art.mid);
    (dx = jx - b[0]), (dz = jz - b[1]);
    put(kinds.indexOf(art.rear), jx, jz, dx, dz, row);
  };
  /** The simulated buses at scene time t. */
  const simulate = (t: number, art: Buses["artic"]) => {
    runs.forEach((r, i) => {
      // back-filled at load (or back on show after a while): the line already has its buses, staggered between lines
      if (r.next < t - r.time) r.next = t - r.time + ((i * 0.618034) % 1) * (r.every || 60);
      for (; r.next <= t; r.next += r.every || 60) {
        // each bus its kind by the route's fleet mix, spread evenly over the buses sent
        if (r.every) out.push({ r: i, t0: r.next, k: kinds.indexOf(busKind(r.ref, (r.sent++ * 0.618034 + i * 0.381966) % 1)) });
      }
    });
    let n = 0;
    for (const bus of out) {
      const r = runs[bus.r], s = r.at(t - bus.t0);
      if (s < 0) continue; // off the line's end
      out[n++] = bus;
      draw(r, s, bus.k, r.sign, art);
    }
    out.length = n;
  };
  const g = movers(st, "traffic", (t, dt) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no buses", e));
    if (!ims.length || !cfg) return;
    for (const im of ims) im.count = 0;
    const now = live ? live(dt > 0) : null;
    if (!now) simulate(t, cfg.artic);
    else for (const bus of now) draw(bus, bus.s, kinds.indexOf(bus.kind), liveSigns[bus.sign] ?? 0, cfg.artic);
    ims.forEach((im, k) => ((im.instanceMatrix.needsUpdate = true), signs[k].done(im.count)));
  }, (on) => void (on ? (leave = transit.subscribe(st.redraw)) : leave?.()));
  /** Every kind at the level's tier (models.json lists the _md/_lo ones). */
  const models = () => Promise.all(kinds.map((k) => glbMesh(tierUrl(`${DIR}${k}.glb`, st.level(), tiers))));
  async function load() {
    const [{ bus = [] }, c, manifest, campus] = await Promise.all([
      mapLines,
      fetch(`${DIR}buses.json`).then((r) => r.json() as Promise<Buses>),
      fetch("/models.json").then((r) => r.json() as Promise<ModelManifest>).catch(() => ({ tiers: [] as string[] })),
      fetch("/transit/campus.json").then((r) => r.json() as Promise<Campus>).catch(() => null), // without it, the simulated buses
    ]);
    (cfg = c), (kinds = Object.keys(c.kinds)), (tiers = new Set(manifest.tiers));
    let cap = 0;
    const labels: SignText[] = [];
    const label = (ref: string, to: string) => {
      const text = signText(ref, to), i = labels.findIndex((l) => l.front === text.front);
      return i < 0 ? labels.push(text) - 1 : i;
    };
    for (const l of bus) {
      const p = path(l.pts);
      runs.push({ ref: l.ref, p, ...schedule(p.len, l.stops, SPEED[l.hw] ?? 10, A, DWELL), off: busLane(l.hw, l.w), next: -Infinity, every: 0, sent: 0, sign: label(l.ref, l.to) });
      cap += Math.ceil(runs[runs.length - 1].time / busiest(l.ref)) + 1;
    }
    tick();
    if (campus && bus.length) (live = liveBuses(campus, bus)), (liveSigns = campus.signs.map((s) => label(...signOf(s))));
    const ms = await models(), mat = signMaterial(labels);
    // any kind may take every bus on the road
    signs = kinds.map((k) => busSigns(c.kinds[k].signs, mat, Math.max(1, cap)));
    ims = ms.map(({ geo, mat }) => fleet(geo, mat, Math.max(1, cap)));
    g.add(...ims, ...signs.map((s) => s.mesh));
  }
  st.onLevel(() => ims.length ? models().then((ms) => ms.forEach(({ geo, mat }, k) => {
    const old = ims[k].geometry;
    (ims[k].geometry = geo), (ims[k].material = mat);
    old.dispose();
  }), (e) => console.warn("no bus models", e)) : undefined);
  const at = new THREE.Matrix4();
  return {
    /** ?dev: where the k-th bus on the road is (counting round), or null with none showing. */
    spot(k: number) {
      const rear = cfg ? kinds.indexOf(cfg.artic.rear) : -1; // an artic counts once, by its front section
      const shown = g.visible ? ims.filter((_, i) => i !== rear) : [];
      let n = shown.reduce((sum, im) => sum + im.count, 0);
      if (!n) return null;
      n = k % n;
      const im = shown.find((im) => n < im.count || ((n -= im.count), false))!;
      im.getMatrixAt(n, at);
      return new THREE.Vector3().setFromMatrixPosition(at);
    },
  };
}
