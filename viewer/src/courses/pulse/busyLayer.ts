// The How busy map mode's own part (campus/modes/): the day and half hour the map shows, each building's level then, which zones.ts
// colours, and the halls in the colour of theirs, wider where more people pass. Fetched when the mode is first picked.
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { loadAcademic } from "../../campus/facts/facts.ts";
import { BUSY } from "../../campus/modes/mapModes.ts";
import type { CampusScene } from "../../campus/scene";
import { gone } from "../../campus/years/past.ts";
import { sceneDate } from "../../life/clock.ts";
import { isLive } from "../../occupancy/areas.ts";
import { occupancy } from "../../occupancy/live.ts";
import { reach } from "../../route/reach/live.ts";
import type { Stage } from "../../stage";
import { ui } from "../../ui/store.ts";
import { levelAt, loadBusy, whenAt } from "./busy.ts";
import { busy } from "./live.ts";

const LIFT = 0.5; // m over the floor, as the route line
/** Line widths by a hall's `wide`, and the white around them that parts them from the ground and the buildings, px. */
const WIDTHS = [2, 3.5, 5.5], CASING = 2.5;
const COLORS = BUSY.map((c) => new THREE.Color(c).toArray());

export async function busyLayer({ scene, redraw }: Pick<Stage, "scene" | "redraw">, campus: Pick<CampusScene, "nodeY">) {
  const [file, dates] = await Promise.all([loadBusy(), loadAcademic()]);
  if (!file) throw new Error("busy.json did not load");
  const over = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false }; // over the buildings, as a route
  const line = (m: LineMaterial, order: number) => Object.assign(new LineSegments2(new LineSegmentsGeometry(), m), { renderOrder: order, frustumCulled: false });
  const lines = WIDTHS.map((w) => [line(new LineMaterial({ ...over, color: 0xffffff, linewidth: w + CASING }), 7), line(new LineMaterial({ ...over, vertexColors: true, linewidth: w }), 8)]);
  const group = new THREE.Group().add(...lines.flat());
  group.name = "busy";
  group.visible = false;
  scene.add(group);

  /** The halls at the current floor spacing, the busiest on top; of the open building only the shown floor. */
  function draw() {
    const { floor, busy: now } = ui.get(), b = floor?.split("/")[0];
    const seen = (id: string) => !gone(id.split("/")[0]) && (!floor || id === floor || id.split("/")[0] !== b);
    const halls = file!.halls.flatMap((h) => {
      const level = now?.when && seen(file!.floors[h.floor]) ? levelAt(h.days, now.when) : undefined;
      return level === undefined ? [] : [{ ...h, level }];
    }).sort((x, y) => x.level - y.level);
    lines.forEach(([casing, color], i) => {
      const at: number[] = [], colors: number[] = [];
      for (const h of halls) if (h.wide === i + 1) {
        const y = campus.nodeY({ id: "", floorId: file!.floors[h.floor], kind: "corridor", point: [h.at[0], h.at[1]] }) + LIFT;
        for (let k = 2; k < h.at.length; k += 2) at.push(h.at[k - 2], y, h.at[k - 1], h.at[k], y, h.at[k + 1]), colors.push(...COLORS[h.level], ...COLORS[h.level]);
      }
      casing.geometry.dispose();
      casing.geometry = color.geometry = new LineSegmentsGeometry().setPositions(at).setColors(colors);
    });
    redraw();
  }

  /** TFDL has its people counted: how full its floors are, on average, now. */
  function library(): number | undefined {
    const { data } = occupancy.get(), floors = isLive(data) ? data.rows.filter((r) => !r.depth) : [];
    return floors.length ? Math.min(2, Math.floor(floors.reduce((sum, r) => sum + r.percent, 0) / floors.length / (100 / 3))) : undefined;
  }

  let shown = "", drawn = "", stop: (() => void) | null = null;
  function sync() {
    const s = ui.get(), on = s.mapMode === "busy";
    if (on && !stop) {
      const timer = setInterval(sync, 60_000), counts = occupancy.subscribe(sync); // the half hours pass
      stop = () => (clearInterval(timer), counts());
    } else if (!on && stop) stop(), (stop = null);
    if (on) {
      const { picked } = busy.get(), when = picked ? { ...picked, live: false } : whenAt(file!, dates, sceneDate(location.search));
      const levels = Object.fromEntries(Object.entries(file!.buildings).flatMap(([b, { days }]) => { const l = when && levelAt(days, when); return l == null ? [] : [[b, l]]; }));
      const counted = when?.live ? library() : undefined;
      if (counted !== undefined) levels.TFDL = counted;
      const key = JSON.stringify([when, counted]);
      if (key !== shown) return (shown = key), ui.set({ busy: { when, levels } }); // which comes back here
    }
    const visible = on && !s.route && !s.explore && !reach.get().from, draws = `${shown} ${s.floor} ${s.explode} ${s.year}`; // a route's and the reach map's lines take the map
    if (visible && draws !== drawn) (drawn = draws), draw();
    if (visible !== group.visible) (group.visible = visible), redraw();
  }
  ui.subscribe(sync);
  busy.subscribe(sync);
  reach.subscribe(sync);
  sync();
}
