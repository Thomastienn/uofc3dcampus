// Red Line CTrains running both ways through University and Brentwood (high only): 3 cars, smooth stops, set off by Calgary Transit's
// timetable, every few minutes on days it does not cover (timetable.ts).
// While they run, the parked trains map/dressing.ts stands at those stations hide.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { railY } from "../../map/ground/rail/draw";
import { onDressed } from "../hooks";
import { mapLines, type Track } from "./lines";
import { farTier } from "./farTier";
import { fleet, glbMesh, loadTimetable, movers } from "./movers";
import { shades } from "./shade";
import { shapeOf, type Shape } from "./shape";
import { nearestArc, path, sample, schedule } from "./path";
import { departures, reach, timed, type Timetable } from "./timetable";

const V = 15.3, A = 0.9, DWELL = 30; // m/s (55 km/h), m/s², s at each station
const EVERY = 180; // s between trains each way, off the timetable
const KINDS = ["sd160", "s200"];
const FAR = 150; // m from the camera a train changes to its plainer model
const ROOF = 3.7; // m over the rails

export function train(st: Stage) {
  const parked: THREE.InstancedMesh[] = [];
  let moving = false;
  // the parked trains often load after the movers' lines: hide each as it comes
  onDressed((url, ims) => {
    if (!url.startsWith("/models/_transit/")) return;
    parked.push(...ims.filter((im): im is THREE.InstancedMesh => im instanceof THREE.InstancedMesh && !parked.includes(im)));
    hide(moving);
  });
  let runs: ReturnType<typeof run>[] = [];
  let cars: THREE.InstancedMesh[] = [], len = 0, asked = false, shade: ReturnType<typeof shades> | undefined, shapes: Shape[] = [], tt: Timetable | null = null;
  const m = new THREE.Matrix4(), e = new THREE.Euler(), a = [0, 0, 0, 0], b = [0, 0, 0, 0];
  /** Rail heads, where the wheels stand. */
  const height = (x: number, z: number) => railY(x, z) ?? st.y(x, z) + MAP_KINDS.rail.y;
  /** A track's schedule for the train's middle, kept 1.5 cars off each end so the whole train is on the line. */
  const run = (t: Track) => {
    const p = path(t.pts), end = 1.5 * len, go = schedule(p.len - 2 * end, t.stops.map((s) => s - end), V, A, DWELL);
    // z grows south: Tuscany is the north end
    const by = timed(tt, "201", t.pts[1] > t.pts[t.pts.length - 1] ? "Tuscany" : "Somerset-Bridlewood", p);
    return { p, end, ...go, line: by?.line, lead: by ? reach(go, by.s - end) * 1000 : 0 };
  };
  /** Each parked mesh's own matrices, kept while its cars on the movers' tracks are zeroed. */
  const own = new Map<THREE.InstancedMesh, Float32Array>();
  /** Parked cars on the movers' tracks out while the movers run, back when they stop; the static shadow map redraws without (or with)
   *  them. Per car, not per mesh: one mesh holds the campus and downtown cars, and the downtown ones stay. */
  const hide = (on: boolean) => {
    moving = on;
    if (!runs.length) return;
    for (const im of parked) {
      const arr = im.instanceMatrix.array as Float32Array;
      if (!own.has(im)) own.set(im, arr.slice());
      const src = own.get(im)!;
      for (let i = 0; i < im.count; i++) {
        const o = 16 * i;
        if (!runs.some(({ p }) => nearestArc(p, src[o + 12], src[o + 14]).d < 100)) continue;
        if (on) arr.fill(0, o, o + 16); // a zero matrix draws nothing
        else arr.set(src.subarray(o, o + 16), o);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    st.renderer.shadowMap.needsUpdate = true;
  };
  const g = movers(st, "trains", (_t, _dt, now) => {
    if (!asked) {
      asked = true;
      Promise.all([mapLines, loadTimetable(), Promise.all(KINDS.map((k) => glbMesh(`/models/_transit/${k}_md.glb`))), ...KINDS.map((k) => glbMesh(`/models/_transit/${k}.glb`))]).then(([lines, times, far, ...ks]) => {
        tt = times;
        ks[0].geo.computeBoundingBox();
        len = ks[0].geo.boundingBox!.max.x - ks[0].geo.boundingBox!.min.x;
        runs = lines.rail.map(run);
        const most = Math.ceil(Math.max(...runs.map((r) => r.time)) / EVERY) + 1;
        cars = ks.map(({ geo, mat }, k) => farTier(fleet(geo, mat, 3 * most * runs.length), far[k].geo, FAR, st.camera));
        shapes = ks.map(({ geo }) => shapeOf(geo, "x")).map((s) => ({ ...s, low: ROOF, high: ROOF, c0: s.z0, c1: s.z1 })); // without the pantograph
        shade = shades(st, 6 * most * runs.length, (x, z) => height(x, z) + 0.02);
        g.add(...cars, shade.mesh);
        hide(g.visible);
      }, (e) => console.warn("no train", e));
    }
    for (const im of cars) im.count = 0;
    shade?.begin();
    for (let d = 0; d < runs.length; d++) {
      const { p, end, at, time, line, lead } = runs[d];
      // by headway the two ways are half of one apart
      for (const q of departures(tt, line, lead, EVERY * 1000, d / 2, now - time * 1000, now)) {
        const s = at((now - q) / 1000);
        if (s < 0) continue;
        const kind = (Math.round(q / 60e3) + d) % 2, im = cars[kind];
        // each car on the chord between its ends, as its bogies ride the rails; local +x along the track
        for (let k = 1; k >= -1; k--) {
          const c = end + s + k * len;
          sample(p, c - len / 2, a), sample(p, c + len / 2, b);
          const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
          const ya = height(a[0], a[1]), yb = height(b[0], b[1]);
          m.makeRotationFromEuler(e.set(0, Math.atan2(a[1] - b[1], b[0] - a[0]), Math.atan2(yb - ya, len), "YXZ")).setPosition(x, (ya + yb) / 2, z);
          im.setMatrixAt(im.count++, m);
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          shade?.add(shapes[kind], x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l);
        }
      }
    }
    for (const im of cars) im.instanceMatrix.needsUpdate = true;
    shade?.done();
  }, hide);
}
