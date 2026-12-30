// The Indoor links map mode's own part (campus/modes/): finds the buildings joined indoors at the clock's hour (joined.ts), which
// zones.ts then colours, and draws the ways between them.
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { stateAt } from "../../campus/facts/hours/closed";
import { hoursOf, routeClock } from "../../campus/facts/hours/spotHours";
import type { CampusScene } from "../../campus/scene";
import { gone } from "../../campus/years/past";
import type { Stage } from "../../stage";
import { ui } from "../../ui/store";
import type { navigator, Prices } from "../nav";
import { BEST } from "../prefs";
import { joined } from "./joined";
import { reach } from "./live";

const LIFT = 0.5; // m over the floor, as the route line

export function joinedLayer({ scene, redraw }: Pick<Stage, "scene" | "redraw">, campus: CampusScene, finder: () => Promise<ReturnType<typeof navigator>>) {
  const over = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false }; // over the buildings, as a route
  const lines = [new LineMaterial({ ...over, color: 0x1b2230, linewidth: 5 }), new LineMaterial({ ...over, color: 0xffffff, linewidth: 2.5 })]
    .map((m, i) => Object.assign(new LineSegments2(new LineSegmentsGeometry(), m), { renderOrder: 7 + i, frustumCulled: false })); // the casing first
  const group = new THREE.Group().add(...lines);
  group.name = "joined";
  group.visible = false;
  scene.add(group);

  let ways: [number, number][] = [], nodes: Prices["nodes"] = [];
  /** The ways at the current floor spacing; of the open building only the shown floor. */
  function draw() {
    const { floor } = ui.get(), b = floor?.split("/")[0];
    const other = (id: string) => !!floor && id !== floor && id.split("/")[0] === b;
    const seen = ways.filter((w) => w.every((v) => !other(nodes[v].floorId))).flat().map((v) => nodes[v]);
    const g = new LineSegmentsGeometry().setPositions(seen.flatMap((n) => [n.point[0], campus.nodeY(n) + LIFT, n.point[1]]));
    lines[0].geometry.dispose();
    for (const l of lines) l.geometry = g;
    redraw();
  }

  let found = "", drawn = "", run = 0, last: unknown[] = [], timer: ReturnType<typeof setInterval> | undefined;
  async function find() {
    const t = ++run, nav = await finder(), at = routeClock();
    if (t !== run) return;
    const shut = new Set([...campus.ids()].filter((b) => gone(b) || stateAt(hoursOf(b), at).state === "closed")), key = [...shut].join();
    if (nav === last[0] && key === last[1]) return; // most minutes
    const p = nav.prices({ id: "", floorId: "outdoor", x: 0, z: 0 }, { ...BEST, rooms: 0 });
    if (!p) throw new Error("the campus graph did not load");
    const r = joined(p, (b) => shut.has(b));
    (ways = r.ways), (nodes = p.nodes), (last = [nav, key]);
    draw();
    ui.set({ joined: r.groups });
  }
  function sync() {
    const s = ui.get(), on = s.mapMode === "indoors", asks = on ? [Math.floor(routeClock().getTime() / 60_000), s.facts?.made, s.year].join() : "";
    if (on !== !!timer) {
      clearInterval(timer);
      timer = on ? setInterval(sync, 60_000) : undefined; // opening and closing times pass
    }
    if (asks !== found) {
      found = asks;
      if (on) find().catch((e) => console.warn("no indoor links", e));
    }
    const visible = on && !s.route && !s.explore && !reach.get().from, draws = `${s.floor} ${s.explode}`; // a route's and the reach map's lines take the map
    if (visible && draws !== drawn) (drawn = draws), draw();
    if (visible !== group.visible) (group.visible = visible), redraw();
  }
  ui.subscribe(sync);
  reach.subscribe(sync);
}
