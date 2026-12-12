// Draws the map mode picked on the map (mapModes.ts): each building and the ground around it in its colour, or the ground by
// its height. The zones come from the exterior models' own outlines, worked out when a mode is first picked.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { onBuilt } from "../../life/hooks";
import { hoursOf, routeClock, ui } from "../../ui/store.ts";
import { exteriorKind } from "../../ui/models.ts";
import { stateAt } from "../facts/closed.ts";
import { colorOf, DATUM_M, GROUND, GROUND_M, type Facts } from "./mapModes.ts";
import { CELL, edge, fill, grid, REACH, RECT, spread, type Grid } from "./territory.ts";
import { zoneUniforms as u } from "./zoneShader";

/** How strongly a zone covers the ground, inside it and along its edge, 0..255. */
const INSIDE = 150, EDGE = 235;

type Triangles = (f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) => void;

export function mapZones(st: Stage, triangles: Triangles) {
  u.cfStops.value.forEach((c, i) => c.set(GROUND[i]));
  u.cfStep.value.set(GROUND_M[0] - DATUM_M, GROUND_M[1]);
  let map: THREE.DataTexture | null = null, zones: Grid | null = null, codes: string[] = [], heights: Record<string, number> = {}, key = "none", modelsIn = false;

  /** The buildings' zones, from their models; needs the models in. */
  function build() {
    const ids = new Map<string, number>(), g = grid(), at = (x: number) => (x - RECT[0]) / CELL, down = (z: number) => (z - RECT[1]) / CELL;
    triangles((code, ax, az, bx, bz, cx, cz) => {
      if (exteriorKind(code) !== "buildings" || code.startsWith("STN_")) return;
      if (!ids.has(code)) ids.set(code, ids.size + 1);
      fill(g, ids.get(code)!, at(ax), down(az), at(bx), down(bz), at(cx), down(cz));
    });
    if (!ids.size) return;
    spread(g, REACH / CELL);
    codes = [...ids.keys()];
    map = new THREE.DataTexture(new Uint8Array(g.w * g.h * 4), g.w, g.h);
    map.magFilter = map.minFilter = THREE.LinearFilter;
    u.cfZoneMap.value = map;
    zones = g;
  }

  /** Bring the colours to the mode, clock and facts now; cheap when nothing changed. */
  function update() {
    const s = ui.get(), m = s.mapMode, at = routeClock();
    const k = [m, m === "open" && Math.floor(at.getTime() / 60_000), !!s.facts].join("|");
    if (k === key || !modelsIn) return;
    key = k;
    u.cfZone.value = m === "ground" ? 2 : 0;
    if (m !== "none" && m !== "ground") {
      if (!zones) build();
      if (zones && map) {
        u.cfZone.value = 1;
        const facts: Facts = { state: (b) => stateAt(hoursOf(b), at).state, dates: (b) => s.facts?.buildings[b]?.completion?.dates, heightM: (b) => heights[b] };
        const rgb = [[0, 0, 0], ...codes.map((b) => { const n = parseInt(colorOf(m, b, facts).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; })];
        const { cells } = zones, out = map.image.data!;
        for (let i = 0; i < cells.length; i++) {
          if (!cells[i]) continue;
          const rim = edge(zones, i), a = rim ? EDGE : INSIDE, c = rgb[cells[i]], dark = (rim ? 0.6 : 1) * a / 255;
          for (let j = 0; j < 3; j++) out[i * 4 + j] = c[j] * dark;
          out[i * 4 + 3] = a;
        }
        map.needsUpdate = true;
      }
    }
    st.redraw();
  }
  fetch("/models.json").then((r) => r.json())
    .then((d: { models: { code: string; heightM: number }[] }) => { heights = Object.fromEntries(d.models.map((x) => [x.code, x.heightM])); key = ""; update(); })
    .catch((e) => console.warn("no models.json: building heights are not known", e));
  onBuilt(() => ((modelsIn = true), update()));
  ui.subscribe(update);
  setInterval(update, 60_000); // opening and closing times pass
}
