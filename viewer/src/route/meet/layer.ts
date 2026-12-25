// A meeting on the map: everyone where they are (dots.ts), each one's way to the place in their own colour, and the place's pin. While the user
// follows a route there, only the people: the route has its own line.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { NavNode } from "../../../../schema/floorplan";
import type { CampusScene } from "../../campus/scene";
import type { Stage } from "../../stage";
import { spotKey, spotName, ui } from "../../ui/store";
import { reach } from "../reach/live";
import { dots } from "./dots";
import { colour, meet } from "./live";
import { middle } from "./middle";
import type { At } from "./room/talk";

const LIFT = 0.5; // m over the floor or ground, as the route line
const AROUND = 120; // m shown each way around someone who stands alone, so their building and the ones beside it are in view
/** Line widths (px): the first person's, how much wider each next one's is under it, so where they walk together every colour shows, and the
 *  white edge that parts them from the ground. */
const WIDTH = 5, STEP = 2.5, EDGE = 3;

/** frame: brings every point into view, until `shown` says they are gone. */
export function meetLayer({ scene, redraw }: Pick<Stage, "scene" | "redraw">, campus: CampusScene, finder: Parameters<typeof middle>[0], endsOf: Parameters<typeof middle>[1],
  frame: (points: THREE.Vector3[], shown: () => boolean) => void) {
  const ways = new THREE.Group(), people = new THREE.Group();
  (ways.name = "meet"), (people.name = "meet-people");
  scene.add(ways, people);
  const point = (n: NavNode) => new THREE.Vector3(n.point[0], campus.nodeY(n) + LIFT, n.point[1]);
  const spot = ({ x, z, floor }: At) => point({ id: "", kind: "space", floorId: floor ?? "outdoor", point: [x, z] });
  const search = middle(finder, endsOf), who = dots(people, spot, redraw);

  let all: THREE.Vector3[] = [], pin: CSS2DObject | null = null;
  const look = () => all.length && frame(all, () => ways.visible && !ui.get().place);
  /** The picked place's ways. As the graph has them: a route is smoothed by its buildings' walls (line/smooth.ts), megabytes of floor plans
   *  to fetch, too much for a look at eight ways from above. */
  function draw() {
    ways.traverse((o) => { if (o instanceof Line2) o.geometry.dispose(), o.material.dispose(); });
    ways.clear(); // a tag leaves the page with it (CSS2DObject "removed")
    redraw();
    const { picked, who, news } = meet.get();
    pin = null;
    all = (news?.people ?? []).flatMap((p) => (p.pos ? [spot(p.pos)] : []));
    if (all.length === 1 && !picked) all = [-AROUND, AROUND].map((d) => all[0].clone().add(new THREE.Vector3(d, 0, d)));
    if (!picked) return;
    const at = picked.walks.map(({ node }, i) => search.way(who[i], node).map(point));
    all.push(...at.flat());
    const line = (pts: number[], color: string | number, linewidth: number, order: number) => {
      const l = new Line2(new LineGeometry().setPositions(pts), new LineMaterial({ color, linewidth, depthTest: false }));
      l.renderOrder = order;
      ways.add(l);
    };
    for (const [i, way] of at.entries()) {
      if (way.length < 2) continue;
      const pts = way.flatMap((p) => p.toArray());
      line(pts, 0xffffff, WIDTH + i * STEP + EDGE, 9);
      line(pts, colour(who[i]), WIDTH + i * STEP, 10 + at.length - i);
    }
    const end = at.find((w) => w.length)?.at(-1);
    if (!end) return;
    const el = document.createElement("div");
    (el.className = "tag pin"), (el.textContent = spotName(picked.place));
    pin = new CSS2DObject(el);
    pin.position.copy(end);
    ways.add(pin);
  }

  /** The ways show on the plain map only: a route, pins of a topic and the reach map take it, and at eye level the lines would show through
   *  walls. The people stay with a route on the map. The place's own card has its own pin. */
  let plain = false;
  function show() {
    const s = ui.get(), map = meet.get().on && !s.explore && !reach.get().from && (!s.walk || s.walk.view === "map"), on = map && !s.route && !s.shown;
    if (pin && pin.visible === !!s.place) (pin.visible = !s.place), redraw();
    if (ways.visible !== on) (ways.visible = on), redraw();
    if (people.visible !== map) (people.visible = map), redraw();
    const back = on && !s.place && !plain;
    plain = on && !s.place;
    if (back) look(); // the place's card or a route there closed: all of them in view again
  }
  let drawn: unknown = null, flown = "", explode = 1;
  function sync() {
    const s = ui.get(), m = meet.get(), me = m.news?.you ?? null;
    if (!m.on && !drawn && !flown) return show();
    if (s.explode !== explode) people.clear(), who.restack();
    // the user's own blue dot says where they are, unless they picked a place by hand
    who.update(m, s.gps.fixed && !s.gps.msg && !m.news?.people.find((p) => p.n === me)?.pos?.still ? me : null);
    const searching = search.check(), now = m.picked ?? (m.news?.people.some((p) => p.pos) ? "people" : null);
    if (now !== drawn || s.explode !== explode) (drawn = now), (explode = s.explode), draw();
    show();
    if (searching || (m.busy && !m.picked)) return;
    // the camera shows them all for another place or other people, not at each step
    const key = m.on && drawn ? [m.picked && spotKey(m.picked.place), m.news?.people.filter((p) => p.pos).map((p) => p.n)].join() : "";
    if (key === flown) return;
    flown = key;
    if (key && plain) draw(), look();
  }
  ui.subscribe(() => meet.get().on && sync());
  meet.subscribe(sync);
  reach.subscribe(show);
}
