// Calgary Transit buses on their real routes (lines.ts, from OpenStreetMap): driven in the traffic (busway.ts, cars/drive.ts), so
// they keep to the lights and queue like anyone, halting at their stops, each sent by Calgary Transit's timetable (timetable.ts), each
// one a model by the fleet's real mix (timetable.ts busKind); in and out at the map's edge or the route's end.
import * as THREE from "three";
import { loadModels } from "../../campus/model";
import { tierUrl } from "../../quality";
import { MAP_KINDS } from "../../map/ground/osmGround";
import type { Stage } from "../../stage";
import { newBus, routeOf, street, under, type Route } from "./busway";
import type { Car } from "./cars/drive";
import type { Graph } from "./cars/graph";
import { mapLines, type BusLine } from "./lines";
import { farTier } from "./farTier";
import { fleet, glbMesh, loadTimetable, movers, ride } from "./movers";
import { path, schedule } from "./path";
import { shades } from "./shade";
import { shapeOf, type Shape } from "./shape";
import { busSigns, signMaterial, signRow, signText, type Panel } from "./signs";
import { busiest, busKind, departures, headway, reach, timed, type TimedLine, type Timetable } from "./timetable";

/** m/s by highway class, m/s², s at each stop: how far a bus sent before the map was opened has come by now. */
const SPEED: Record<string, number> = { trunk: 16, primary: 14, secondary: 13, tertiary: 11, unclassified: 8 };
const A = 1.2, DWELL = 18;
const WAIT = 60; // s a bus may wait to set off while another stands where it starts
const FAR = 150; // m from the camera a bus changes to its plainer model
const DIR = "/models/_vehicles/";
/** models/_vehicles/buses.json (build_bus.py): each bus kind's sign panels; the artic's two sections (front origin on its middle axle,
 *  rear on the joint) and where its axles and joint sit, m ahead of the whole bus's centre. */
interface Buses { kinds: Record<string, { signs: Panel[] }>; artic: { front: string; rear: string; ahead: number; mid: number; joint: number; behind: number; length: number } }
/** Kinds with full-colour signs, white text (the Nova LFS CNG); the rest amber. */
const WHITE = new Set(["bus_nova_cng"]);

/** A bus line's run: its line and way on the streets, its schedule; line, lead: its line of the timetable and the ms from its start to
 *  the stop that is timed at; done: the date (ms) up to which its buses are sent, due: when those still waiting were to set off;
 *  sent: buses sent so far, for each one's kind. */
interface Run { ref: string; l: BusLine; way: Route | null; at: (t: number) => number; time: number; line?: TimedLine; lead: number; done: number; due: number[]; sent: number }

/** A bus out: the car that drives it, its run and kind (indices), its pose (x, z, dx, dz) at the street's last step (seen) and the one
 *  before (was), and an artic's rear axle (x, z). */
interface Bus { c: Car; r: number; k: number; was: number[]; seen?: number[]; rear: number[] | null }

export function buses(st: Stage) {
  let asked = false, cfg: Buses | undefined, kinds: string[] = [], tiers = new Set<string>();
  let ims: THREE.InstancedMesh[] = [], cap = 0, signs: ReturnType<typeof busSigns>[] = [], shade: ReturnType<typeof shades> | undefined, shapes: Shape[] = [];
  const runs: Run[] = [], m = new THREE.Matrix4();
  let out: Bus[] = []; // buses on the road
  let tt: Timetable | null = null, last = 0;
  /** Kind k's next instance at x, z heading dx, dz, its sign showing atlas row; reach: m to its wheels either way. */
  const put = (k: number, x: number, z: number, dx: number, dz: number, row: number, reach: number) => {
    ride(st, m, x, z, dx, dz, reach);
    const i = ims[k].count++;
    ims[k].setMatrixAt(i, m);
    signs[k].place(i, m, row);
    shade?.add(shapes[k], x, z, dx, dz);
  };
  /** Sends a bus of run r (index i), s m along its line by now; false: another is in its place. */
  const send = (r: Run, i: number, s: number, g: Graph) => {
    // each bus its kind by the route's fleet mix, spread evenly over the buses sent
    const k = kinds.indexOf(busKind(r.ref, (r.sent++ * 0.618034 + i * 0.381966) % 1)), art = cfg!.artic, long = k === kinds.indexOf(art.front);
    r.way ??= routeOf(g, r.l.pts, r.l.stops);
    if (k < 0 || s < 0 || !r.way.way.length || out.length >= cap) return true; // a kind buses.json lacks
    // the front sign is on the windscreen: a bus is as long as twice that; its axles a fair share of it
    const l = long ? art.length : 2 * cfg!.kinds[kinds[k]].signs.find((q) => q.cell === "front")!.o[2];
    const c = newBus(g, r.way, s, l + 0.9, long ? art.ahead - art.mid : l * 0.5, long ? art.ahead : l * 0.28, (r.sent * 0.618034) % 1);
    if (under(c, out.map((b) => b.c)).length) return false;
    for (const x of under(c, street.cars)) x.e = -1; // off on a new trip
    out.push({ c, r: i, k, was: [0, 0, 0, 0], rear: null });
    return true;
  };
  const g = movers(st, "traffic", (_t, _dt, now) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no buses", e));
    if (!ims.length || !cfg || !street.g) return;
    const art = cfg.artic, front = kinds.indexOf(art.front), rear = kinds.indexOf(art.rear), n = out.length;
    if (now - last >= 1000) (last = now), runs.forEach((r, i) => {
      // back-filled at load (or back on show after a while): the line already has its buses, staggered between lines
      if (r.done < now - r.time * 1000) (r.done = now - r.time * 1000), (out = out.filter((b) => b.r !== i));
      r.due.push(...departures(tt, r.line, r.lead, headway(r.ref, new Date(now)) * 1000, (i * 0.618034) % 1, r.done, now));
      r.done = now;
      // lines that start at one stop in one minute: the second bus waits there for the first to be off
      r.due = r.due.filter((d) => {
        const late = (now - d) / 1000;
        return !send(r, i, late < WAIT ? 0 : r.at(late), street.g!) && late < WAIT;
      });
    });
    out = out.filter((b) => b.c.e >= 0); // off the line's end
    if (n !== out.length || street.buses.length !== out.length) street.buses = out.map((b) => b.c);
    for (const im of ims) im.count = 0;
    shade?.begin();
    for (const b of out) {
      const { c, seen } = b, row = signRow(b.r, +WHITE.has(kinds[b.k]));
      if (!c.x && !c.z) continue; // not on the road till the traffic's next step
      // the street's step before the last, to slide from
      if (!seen || seen[0] !== c.x || seen[1] !== c.z) (b.was = seen ?? [c.x, c.z, c.dx, c.dz]), (b.seen = [c.x, c.z, c.dx, c.dz]);
      const f = street.f, q = b.was, x = q[0] + (c.x - q[0]) * f, z = q[1] + (c.z - q[1]) * f, ux = q[2] + (c.dx - q[2]) * f, uz = q[3] + (c.dz - q[3]) * f, l = Math.hypot(ux, uz) || 1, dx = ux / l, dz = uz / l;
      if (b.k !== front) {
        put(b.k, x, z, dx, dz, row, c.base / 2);
        continue;
      }
      // the artic: the front section on its middle axle, the rear one trailing from the joint, its own axle drawn along behind
      const jx = x + dx * art.joint, jz = z + dz * art.joint, L = art.joint - art.behind, [rx, rz] = b.rear ?? [jx - dx * L, jz - dz * L];
      const d = Math.hypot(jx - rx, jz - rz) || 1, ex = (jx - rx) / d, ez = (jz - rz) / d;
      b.rear = [jx - ex * L, jz - ez * L];
      put(front, x + dx * art.mid, z + dz * art.mid, dx, dz, row, c.base / 2);
      put(rear, jx, jz, ex, ez, row, L / 2);
    }
    ims.forEach((im, k) => ((im.instanceMatrix.needsUpdate = true), signs[k].done(im.count)));
    shade?.done();
  });
  /** Every kind at the level's tier (models.json lists the _md/_lo ones). */
  const models = () => Promise.all(kinds.map((k) => glbMesh(tierUrl(`${DIR}${k}.glb`, st.level(), tiers))));
  async function load() {
    const [{ bus = [] }, c, manifest, times] = await Promise.all([
      mapLines,
      fetch(`${DIR}buses.json`).then((r) => r.json() as Promise<Buses>),
      loadModels().catch(() => ({ tiers: [] as string[] })),
      loadTimetable(),
    ]);
    tt = times;
    (cfg = c), (kinds = Object.keys(c.kinds)), (tiers = new Set(manifest.tiers));
    for (const l of bus) {
      const p = path(l.pts), go = schedule(p.len, l.stops, SPEED[l.hw] ?? 10, A, DWELL), by = timed(tt, l.ref, l.to, p);
      runs.push({ ref: l.ref, l, way: null, ...go, line: by?.line, lead: by ? reach(go, by.s) * 1000 : 0, done: -Infinity, due: [], sent: 0 });
      cap += 2 * Math.ceil(runs[runs.length - 1].time / busiest(l.ref)); // twice what a clear road holds: the lights hold them up
    }
    const ms = await models(), far = await Promise.all(kinds.map((k) => glbMesh(`${DIR}${k}_md.glb`))), mat = signMaterial(bus.map((l) => signText(l.ref, l.to)));
    // any kind may take every bus on the road
    signs = kinds.map((k) => busSigns(c.kinds[k].signs, mat, Math.max(1, cap)));
    ims = ms.map(({ geo, mat }, k) => farTier(fleet(geo, mat, Math.max(1, cap)), far[k].geo, FAR, st.camera));
    shapes = ms.map(({ geo }) => shapeOf(geo));
    shade = shades(st, 2 * Math.max(1, cap), (x, z) => st.y(x, z) + MAP_KINDS.road.y + 0.05); // an artic is two
    g.add(...ims, ...signs.map((s) => s.mesh), shade.mesh);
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
