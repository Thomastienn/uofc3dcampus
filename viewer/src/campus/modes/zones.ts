// Draws the map mode picked on the map (mapModes.ts): each building and the ground around it in its colour, the car parks in
// theirs, or the ground by its height; and in a past year on the normal map, the footprint of each building not there yet.
// The zones come from the exterior models' own outlines, worked out when a mode or a past year is first picked.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { onBuilt } from "../../life/hooks";
import { loadParking, loadSeen, type Parking, type Seen } from "../../map/places/parking/parking.ts";
import { loadIndex } from "../../findings/load.ts";
import { loadPlaces } from "../../map/places/places.ts";
import { ui } from "../../ui/store.ts";
import { exteriorKind } from "../../ui/settings/models.ts";
import { stateAt } from "../facts/hours/closed.ts";
import { hoursOf, routeClock } from "../facts/hours/spotHours.ts";
import { loadRoomFacts } from "../facts/facts.ts";
import { loadModels } from "../model.ts";
import type { CampusScene } from "../scene";
import { gone, onYear } from "../years/past.ts";
import { later, play } from "../years/play.ts";
import { LATER } from "../years/years.ts";
import { placesBy, seatsBy, type Counts } from "./counts.ts";
import { colorOf, DATUM_M, GROUND, GROUND_M, lotColor, type Facts, type MapMode } from "./mapModes.ts";
import { CELL, edge, fill, fillRing, grid, REACH, RECT, spread, type Grid } from "./territory.ts";
import { zoneUniforms as u } from "./zoneShader";

/** How strongly a zone covers the ground, inside it and along its edge, 0..255. */
const INSIDE = 150, EDGE = 235;
/** A car park with no outline in the data (a parkade, a residence loop) is a round marker of this radius, metres: where it is, not its shape. */
const MARK_R = 11;

const gridX = (x: number) => (x - RECT[0]) / CELL, gridY = (z: number) => (z - RECT[1]) / CELL;
/** Zones and the colour of each, null for none; ids count from 1. at: the cells that are in one, where these are few (the footprints: a 20th of the grid, painted at each step of the year slider). */
interface Zones { g: Grid; colors: (string | null)[]; at?: number[] }
function lotZones(p: Parking, seen: Seen | null): Zones {
  const g = grid();
  p.lots.forEach((l, i) => {
    const rings = l.osm.flatMap((o) => (o.id && seen?.lots[o.id] ? [seen.lots[o.id].outline] : []));
    if (!rings.length) rings.push(Array.from({ length: 24 }, (_, k) => [l.x + MARK_R * Math.cos((k * Math.PI) / 12), l.z + MARK_R * Math.sin((k * Math.PI) / 12)]));
    for (const r of rings) fillRing(g, i + 1, r.map(([x, z]) => [gridX(x), gridY(z)]));
  });
  return { g, colors: p.lots.map((l) => lotColor(l.kinds)) };
}

type Triangles = (f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) => void;

export function mapZones(st: Stage, triangles: Triangles, campus: Pick<CampusScene, "nodeY">) {
  u.cfStops.value.forEach((c, i) => c.set(GROUND[i]));
  u.cfStep.value.set(GROUND_M[0] - DATUM_M, GROUND_M[1]);
  let map: THREE.DataTexture | null = null, zones: Grid | null = null, feet: Omit<Zones, "colors"> | null = null, lots: Zones | null = null, codes: string[] = [], heights: Record<string, number> = {}, key = "none", modelsIn = false;
  const counts: Partial<Record<MapMode, Counts>> = {};
  /** The file f, or an error when it did not load. */
  const here = <T>(f: T | null): T => {
    if (!f) throw new Error("the file did not load");
    return f;
  };
  /** What a mode needs beyond the store's facts, fetched when it is first picked, and again on a later pick if that failed. */
  const needs: Partial<Record<MapMode, () => Promise<unknown>>> = {
    study: () => loadPlaces().then((p) => (counts.study = placesBy(p.places, ["study"]))),
    food: () => loadPlaces().then((p) => (counts.food = placesBy(p.places, ["food", "cafe"]))),
    seats: () => loadRoomFacts().then((f) => (counts.seats = seatsBy(here(f).rooms))),
    busy: () => import("../../courses/pulse/busyLayer.ts").then((m) => m.busyLayer(st, campus)),
    energy: () => loadIndex().then(here), washrooms: () => loadIndex().then(here),
    parking: () => Promise.all([loadParking(), loadSeen()]).then(([p, seen]) => (lots = lotZones(here(p), seen))),
  };

  /** The ground each building stands on, from its model; needs the models in. */
  function build() {
    const ids = new Map<string, number>(), g = grid();
    triangles((code, ax, az, bx, bz, cx, cz) => {
      if (exteriorKind(code) !== "buildings" || code.startsWith("STN_")) return;
      if (!ids.has(code)) ids.set(code, ids.size + 1);
      fill(g, ids.get(code)!, gridX(ax), gridY(az), gridX(bx), gridY(bz), gridX(cx), gridY(cz));
    });
    if (!ids.size) return;
    feet = { g, at: [] };
    g.cells.forEach((id, i) => id && feet!.at!.push(i));
    codes = [...ids.keys()];
  }

  function paint({ g, colors, at }: Zones) {
    if (!map) {
      map = new THREE.DataTexture(new Uint8Array(g.w * g.h * 4), g.w, g.h);
      map.magFilter = map.minFilter = THREE.LinearFilter;
      u.cfZoneMap.value = map;
    }
    const rgb = [[0, 0, 0], ...colors.map((c) => { if (!c) return null; const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; })];
    const { cells } = g, out = map.image.data!;
    out.fill(0); // the buildings' zones and the car parks share the texture
    for (let k = 0; k < (at ?? cells).length; k++) {
      const i = at ? at[k] : k, c = rgb[cells[i]];
      if (!cells[i] || !c) continue;
      const rim = edge(g, i), a = rim ? EDGE : INSIDE, dark = (rim ? 0.6 : 1) * a / 255;
      for (let j = 0; j < 3; j++) out[i * 4 + j] = c[j] * dark;
      out[i * 4 + 3] = a;
    }
    map.needsUpdate = true;
  }

  /** Bring the colours to the mode, clock and facts now; cheap when nothing changed. */
  function update() {
    const s = ui.get(), m = s.mapMode, at = routeClock(), past = m === "none" && s.year !== null && play.get().status !== "playing";
    const k = [m, past, m === "open" && Math.floor(at.getTime() / 60_000), m === "indoors" && JSON.stringify(s.joined), m === "busy" && JSON.stringify(s.busy), s.facts?.made, s.year, !!s.foundModes].join("|");
    if (k === key || !modelsIn) return;
    key = k;
    const need = needs[m];
    delete needs[m];
    need?.().then(() => ((key = ""), update())).catch((e) => ((needs[m] = need), console.warn(`no data for the ${m} map mode`, e)));
    u.cfZone.value = m === "ground" ? 2 : m === "parking" ? 3 : past ? 4 : 0;
    if (past && !feet) build();
    if (past && feet) paint({ ...feet, colors: codes.map((b) => (later(b) ? LATER : null)) });
    if (m !== "none" && m !== "ground" && m !== "parking") {
      if (!feet) build();
      if (!zones && feet) spread(zones = { ...feet.g, cells: feet.g.cells.slice() }, REACH / CELL);
      if (zones) {
        u.cfZone.value = 1;
        const facts: Facts = {
          state: (b) => stateAt(hoursOf(b), at).state, dates: (b) => s.facts?.buildings[b]?.completion?.dates, name: (b) => s.buildings.find((x) => x.id === b)?.name, heightM: (b) => heights[b],
          inside: (b) => s.facts?.buildings[b]?.inside, count: (c, b) => counts[c]?.[b], found: s.foundModes, joined: s.joined, busy: s.busy?.levels,
        };
        paint({ g: zones, colors: codes.map((b) => (gone(b) ? null : colorOf(m, b, facts))) });
      }
    }
    if (m === "parking") paint(lots ?? { g: grid(), colors: [] });
    st.redraw();
  }
  loadModels().then((d) => { heights = Object.fromEntries(d.models.map((x) => [x.code, x.heightM])); key = ""; update(); })
    .catch((e) => console.warn("no models.json: building heights are not known", e));
  onBuilt(() => ((modelsIn = true), update()));
  ui.subscribe(update);
  onYear(() => { if (ui.get().mapMode !== "none") (key = ""), update(); }); // while the years play, one is finished within its year too
  play.subscribe(update);
  setInterval(update, 60_000); // opening and closing times pass
}
