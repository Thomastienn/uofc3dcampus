// Draws the sun map: heights from the terrain, the exterior models and the mapped trees, once when the mode is first picked, then for each
// moment of the slider one sweep of them (shade.ts), or for the whole day one each quarter of an hour, painted on the ground by zoneShader.ts.
import * as THREE from "three";
import type { Stage } from "../../../stage";
import { bare, sceneDate, sunAt } from "../../../life/clock.ts";
import { trees } from "../../../map/ground/dressing.ts";
import { pickTree, type Variant } from "../../../map/ground/instancing/variants.ts";
import { located } from "../../../map/location/gps.ts";
import { paced, type Pace } from "../../../paced.ts";
import { actions, ui, type PoiRef } from "../../../ui/store.ts";
import { gone } from "../../years/past.ts";
import { CELL, RECT } from "../territory.ts";
import { setStops, zoneUniforms as u } from "../zoneShader.ts";
import type { Triangles } from "../zones.ts";
import { clock, days, first, HOURS, hoursSay, hourStep, NOW, parts, until } from "./day.ts";
import { sunMap, type Seat } from "./live.ts";
import { crown, field, highest, lit, raise, roofed, sweep, wholeDay, type Field } from "./shade.ts";

const W = RECT[2] / CELL, H = RECT[3] / CELL, HOUR = 3_600_000;
const gx = (x: number) => (x - RECT[0]) / CELL, gz = (z: number) => (z - RECT[1]) / CELL;
/** A crown's radius for each metre of the tree's height, a guess about the middle of what models/_trees draws for each group. */
const WIDE = { c: 0.18, b: 0.33 };
/** Rows of seats in the card. */
const ROWS = 6;

export function sunLayer(st: Stage, triangles: Triangles) {
  let f: Field | null = null, roofsOf: number | null | undefined, leaves: boolean | undefined, max = 0, kinds: Variant[] = [];
  let map: THREE.DataTexture | null = null, seats: { spot: PoiRef; i: number }[] = [], on = false, shown = "", queued = false, job: Pace = {};
  /** The last whole day added up: each cell's share of it in the sun, 0 to 255 * n. */
  let total: { of: string; n: number; sum: Uint16Array } | null = null;
  const ready = fetch("/models/_trees/variants.json").then((r) => r.json()).then((v) => void (kinds = v)).catch((e) => console.warn("no trees in the sun map", e));

  /** The heights for the buildings and leaves of the day shown. */
  function heights(leafy: boolean): Field {
    const { year } = ui.get();
    if (!f || roofsOf !== year) {
      f ??= field(W, H, CELL, (x, z) => st.y(RECT[0] + x * CELL, RECT[1] + z * CELL));
      f.roofs.set(f.land);
      triangles((code, ax, az, bx, bz, cx, cz, ay, by, cy) => gone(code) || raise(f!, gx(ax), gz(az), gx(bx), gz(bz), gx(cx), gz(cz), ay, by, cy));
      roofsOf = year, leaves = undefined;
      const seat = (p: PoiRef) => /^(bench|picnic|outdoor seating)/i.test(p.name);
      seats = (actions.ofKind(["bench", "outdoor"]) as PoiRef[]).filter(seat).map((spot) => ({ spot, i: Math.floor(gz(spot.z)) * W + Math.floor(gx(spot.x)) }))
        .filter(({ spot, i }) => gx(spot.x) >= 0 && gx(spot.x) < W && i >= 0 && i < W * H && !roofed(f!, i));
    }
    if (leaves !== leafy) {
      f.tops.set(f.roofs);
      for (const { x, z, h, want } of kinds.length ? trees() : []) {
        const v = pickTree(kinds, x, z, want), cone = v.group === "c", needles = cone && v.kind !== "siberian_larch";
        if (needles || leafy) crown(f, gx(x), gz(z), h || v.h || 8, (h || v.h || 8) * WIDE[cone ? "c" : "b"], cone);
      }
      leaves = leafy, max = highest(f), total = null;
    }
    return f;
  }

  /** The nearest seats `fits` picks, from you or the middle of the map. */
  function near(fits: (i: number) => boolean, say: (i: number) => string): Seat[] {
    const p = ui.get().gps.fixed ? located() : null, at = p && gx(p.x) >= 0 && gx(p.x) < W && gz(p.z) >= 0 && gz(p.z) < H ? p : st.controls.target;
    return seats.filter((s) => fits(s.i)).map((s) => ({ ...s, m: Math.hypot(s.spot.x - at.x, s.spot.z - at.z) })).sort((a, b) => a.m - b.m).slice(0, ROWS).map(({ spot, i, m }) => ({ spot, m, say: say(i) }));
  }

  function paint(colors: readonly string[], write: (out: Uint8Array) => void) {
    if (!map) {
      map = new THREE.DataTexture(new Uint8Array(W * H), W, H, THREE.RedFormat);
      map.magFilter = map.minFilter = THREE.LinearFilter;
    }
    write(map.image.data as Uint8Array);
    map.needsUpdate = true;
    setStops(colors);
    u.cfZoneMap.value = map;
    u.cfZone.value = 4;
    st.redraw();
  }

  async function draw() {
    const { day, at, view, light: l } = sunMap.get();
    if (!on || !day) return;
    const g = heights(bare(new Date(at)) < 0.5), out = () => map!.image.data as Uint8Array, sunny = (i: number) => out()[i] > 127;
    if (view === "now") {
      paint(NOW, (o) => sweep(g, sunAt(new Date(at)), o));
      return sunMap.say({ busy: false, seats: { sunny: seats.filter((s) => sunny(s.i)).length, of: seats.length,
        near: near(sunny, (i) => { const t = until(at, l.set, (t) => lit(g, i, sunAt(new Date(t)), max)); return `Sun until ${clock(t)}${t === l.set ? " (sunset)" : ""}`; }) } });
    }
    const { n, mid } = parts(l);
    if (total?.of !== day.date) {
      sunMap.say({ busy: true, seats: null });
      const mine: Pace = (job = { hurry: true });
      const sum = await paced(wholeDay(g, n, (k) => sunAt(new Date(mid(k)))), mine, "sun").catch(() => null); // let go of: something else is shown by now
      if (!sum || mine.gone) return;
      total = { of: day.date, n, sum };
    }
    const { sum } = total!, most = 5 * hourStep(l), hours = (i: number) => (sum[i] / (255 * n)) * ((l.set - l.rise) / HOUR);
    const k = (255 * (l.set - l.rise)) / HOUR / (255 * n * most);
    paint(HOURS, (o) => { for (let i = 0; i < o.length; i++) o[i] = sum[i] * k; });
    sunMap.say({ busy: false, seats: { sunny: 0, of: seats.length, near: near(() => true, (i) => hoursSay(hours(i))) } });
  }
  /** Draw once in the next frame, however many changes came before it: a drag of the slider sends more than one a frame. */
  function ask() {
    job.gone = true;
    if (queued) return;
    queued = true;
    void ready.then(() => requestAnimationFrame(() => {
      queued = false;
      draw().catch((e) => { console.error("the sun map", e); sunMap.say({ busy: false, msg: "The sun map could not be worked out." }); });
    }));
  }

  function update() {
    const s = ui.get(), now = s.mapMode === "sun";
    if (now && !on) {
      const at = sceneDate(location.search).getTime();
      on = true, shown = "";
      sunMap.say({ busy: true, msg: "" });
      sunMap.setDay(days(at)[0], first(at));
    } else if (!now && on) on = false, job.gone = true;
    const m = sunMap.get(), k = [m.day?.date, m.view, m.view === "now" && m.at, s.year].join("|");
    if (on && k !== shown) shown = k, ask();
  }
  ui.subscribe(update);
  sunMap.subscribe(update);
  st.controls.addEventListener("end", () => { if (on && !queued && sunMap.get().seats) ask(); }); // the map moved: other seats are nearest
  update();
}
