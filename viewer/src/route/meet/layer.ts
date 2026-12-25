// The meeting's search, and its picked place on the map: each person's way there in their own colour, their number where they start, and
// the place's pin; with nothing found yet, the numbers alone. One search per person over the walking graph (reach/search.ts), so every way is priced and timed as a route is.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { NavNode } from "../../../../schema/floorplan";
import { closedOnArrival, openAt, routeClock } from "../../campus/facts/hours/spotHours";
import type { CampusScene } from "../../campus/scene";
import { routeWeather } from "../../life/hooks";
import type { Stage } from "../../stage";
import { actions, buildingOf, isSpot, spotKey, spotName, ui, type BuildingRef, type Spot } from "../../ui/store";
import type { navigator, Place } from "../nav";
import { fastestOutdoor } from "../prefs";
import { OFF_GRAPH } from "../reach/layer";
import { reach } from "../reach/live";
import { reachFrom, reachMinutes, wayTo } from "../reach/search";
import { fairest, firstOfEach, type Person } from "./fairest";
import { meet, WHO } from "./live";
import { findPick, KINDS, MIN_STARTS, startName, type Start } from "./share";

const LIFT = 0.5; // m over the floor or ground, as the route line
const AROUND = 120; // m shown each way around a start that stands alone, so its building and the ones beside it are in view
/** Line widths (px): the first person's, how much wider each next one's is under it, so where they walk together every colour shows, and the
 *  white edge that parts them from the ground. */
const WIDTH = 5, STEP = 2.5, EDGE = 3;

/** endsOf: where a walk to or from a spot may end (walks.ts). frame: brings every point into view, until `shown` says they are gone. */
export function meetLayer({ scene, redraw }: Pick<Stage, "scene" | "redraw">, campus: CampusScene, finder: () => Promise<ReturnType<typeof navigator>>,
  endsOf: (s: Spot | BuildingRef) => Promise<{ at: Place }[]>, frame: (points: THREE.Vector3[], shown: () => boolean) => void) {
  const group = new THREE.Group();
  group.name = "meet";
  scene.add(group);
  const point = (n: NavNode) => new THREE.Vector3(n.point[0], campus.nodeY(n) + LIFT, n.point[1]);

  /** The people of the last search, in the order they were added: the picked place's ways are read from their walks. */
  let people: Person[] = [], run = 0;
  /** keep: the same people and kind, so the picked place stays while it is still one. */
  async function search(keep: boolean) {
    const t = ++run, { starts, kind, pick } = meet.get(), { one, kinds } = KINDS.find((k) => k.id === kind)!, all = starts.length > 2 ? "all" : "both";
    const say = (msg: string) => (t === run ? meet.say({ busy: false, msg, found: [], picked: null }) : undefined);
    if (starts.length < MIN_STARTS) return say("");
    meet.say({ ...meet.get(), busy: true, msg: "" });
    const pause = () => new Promise((r) => setTimeout(r)); // the panel draws between two searches
    await pause();
    const [find, doors] = await Promise.all([finder(), Promise.all(starts.map(endsOf))]);
    const { prefs, pace, outdoorMode } = ui.get(), leave = routeClock(), closed = closedOnArrival(leave, pace), slip = outdoorMode === "fastest" ? fastestOutdoor(routeWeather()) : 0;
    /** The graph's node for a place, -1 where no walkway or corridor is near. */
    const nodeAt = (at: Place) => {
      const v = find.at(at), n = v !== undefined && find.nodes[v];
      return n && Math.hypot(n.point[0] - at.x, n.point[1] - at.z) <= OFF_GRAPH ? v! : -1;
    };
    const who: Person[] = [];
    for (const [i, ds] of doors.entries()) {
      await pause();
      if (t !== run) return;
      const from = ds.filter(({ at }) => nodeAt(at) >= 0), p = from.length ? find.prices(from[0].at, prefs) : null;
      if (!p) return say(`No mapped walkway is near ${startName(starts[i])}. Tap it to pick a place close by.`);
      const r = reachFrom(p, closed, from.slice(1).map(({ at }) => nodeAt(at)));
      who.push({ reach: r, min: reachMinutes(r, pace, slip) });
    }
    const spots = actions.ofKind([...kinds]);
    if (!spots.length) return say(`No ${one} is in the map data.`);
    const places = await Promise.all(spots.map(async (place) => ({ place, ends: (await endsOf(place)).map(({ at }) => nodeAt(at)).filter((v) => v >= 0) })));
    if (t !== run) return;
    // all of them in one building: its hours keep none of them out (spotHours.ts openAt)
    const own = starts.map((s) => (isSpot(s) ? buildingOf(s) : s.id)), inside = own.every((b) => b === own[0]) ? own[0] : undefined;
    const { meetings, shut, stuck } = fairest(places, who, (p, min) => openAt(p, new Date(leave.getTime() + min * 60_000), inside).state !== "closed");
    if (stuck.length) return say(`No ${one} can be reached from ${startName(starts[stuck[0]])} right now: the ways there are locked or closed.`);
    if (!meetings.length) return say(shut ? `No ${one} you can ${all} reach is still open when you get there.` : `No ${one} can be reached by ${all} of you without a card.`);
    // one row for places of a name on a floor; outdoors a bench is told from the next by what it is near
    const found = firstOfEach(meetings, (p) => `${spotName(p)}|${("kind" in p && p.floorId) || ("kind" in p ? p.sub : spotKey(p))}`);
    people = who;
    const was = keep ? meet.get().picked : null, linked = pick ? findPick(found, pick) : undefined;
    meet.say({ busy: false, msg: "", found, picked: linked ?? (!pick && was ? found.find((m) => spotKey(m.place) === spotKey(was.place)) : undefined) ?? found[0], passed: !!pick && !linked });
  }

  const wipe = () => {
    group.traverse((o) => { if (o instanceof Line2) o.geometry.dispose(), o.material.dispose(); });
    group.clear(); // a tag leaves the page with it (CSS2DObject "removed")
    redraw();
  };
  const tag = (cls: string, text: string, at: THREE.Vector3, color?: string) => {
    const el = document.createElement("div");
    el.className = `tag ${cls}`;
    el.textContent = text;
    if (color) el.style.background = color;
    const t = new CSS2DObject(el);
    t.position.copy(at);
    group.add(t);
    return t;
  };
  /** Where a start stands on the map: a building's middle, else its own spot. */
  async function spotOf(s: Start) {
    const c = !isSpot(s) && [...campus.buildings()].find((b) => b.id === s.id)?.entry.center, at = c ? { x: c[0], z: c[1], floorId: "outdoor" } : (await endsOf(s))[0]?.at;
    return at ? point({ id: "", kind: "space", floorId: at.floorId, point: [at.x, at.z] }) : null;
  }
  let drawing = 0;
  /** The numbers alone, before there is a way to draw. */
  async function mark(starts: Start[], fly: boolean) {
    const t = ++drawing, at = await Promise.all(starts.map(spotOf));
    if (t !== drawing) return;
    all = at.filter((p) => p !== null);
    if (all.length === 1) all = [-AROUND, AROUND].map((d) => all[0].clone().add(new THREE.Vector3(d, 0, d)));
    at.forEach((p, i) => p && tag("route-stop meet-who", `${i + 1}`, p, WHO[i]));
    if (fly) look();
    show();
  }
  let all: THREE.Vector3[] = [];
  const look = () => all.length && frame(all, () => group.visible && !ui.get().place);
  /** The picked place's ways; `fly`: with the camera, for another place or other people. As the graph has them: a route is smoothed by its
   *  buildings' walls (line/smooth.ts), megabytes of floor plans to fetch, too much for a look at five ways from above. */
  function draw(fly: boolean) {
    const { picked, starts, on } = meet.get();
    wipe();
    pin = null;
    all = [];
    drawing++;
    if (!picked) return void (on && starts.length && mark(starts, fly).catch(console.error));
    const ways = picked.walks.map(({ node }, i) => wayTo(people[i].reach, node)), at = ways.map((w) => w.map(point));
    all = at.flat();
    if (fly) look();
    const line = (pts: number[], color: string | number, linewidth: number, order: number) => {
      const l = new Line2(new LineGeometry().setPositions(pts), new LineMaterial({ color, linewidth, depthTest: false }));
      l.renderOrder = order;
      group.add(l);
    };
    for (const [i, way] of ways.entries()) {
      if (way.length > 1) {
        const pts = at[i].flatMap((p) => p.toArray());
        line(pts, 0xffffff, WIDTH + i * STEP + EDGE, 9);
        line(pts, WHO[i], WIDTH + i * STEP, 10 + ways.length - i);
      }
      if (way.length) tag("route-stop meet-who", `${i + 1}`, at[i][0], WHO[i]);
    }
    const end = at.find((w) => w.length)?.at(-1);
    if (end) pin = tag("pin", spotName(picked.place), end);
    show();
  }

  /** Shown on the plain map only: a route, pins of a topic and the reach map take it, and at eye level the lines would show through walls.
   *  The place's own card has its own pin. */
  let pin: CSS2DObject | null = null, plain = false;
  function show() {
    const s = ui.get(), on = meet.get().on && !s.route && !s.shown && !s.explore && !reach.get().from;
    if (pin && pin.visible === !!s.place) (pin.visible = !s.place), redraw();
    if (group.visible !== on) (group.visible = on), redraw();
    const back = on && !s.place && !plain;
    plain = on && !s.place;
    if (back) look(); // the place's card or a route there closed: all of them in view again
  }
  /** What the search was last done for, and what is drawn. */
  let on = false, asked = "", from = meet.get().starts, kind = meet.get().kind, sources: unknown[] = [], drawn: unknown = null, flown = "", explode = 1;
  function sync() {
    const s = ui.get(), m = meet.get();
    if (m.on) {
      const asks = JSON.stringify([m.kind, s.prefs, s.pace, s.icy, s.outdoorMode, s.leaveAt, s.buildings.length]), now = [s.facts, s.dining, s.osm];
      // opened again: what is open has moved on
      if (!on || asks !== asked || m.starts !== from || now.some((x, i) => x !== sources[i])) {
        const keep = on && m.starts === from && m.kind === kind;
        if (!keep) flown = ""; // the camera shows where the new ones are, whatever place comes out first
        (on = true), (asked = asks), (from = m.starts), (kind = m.kind), (sources = now);
        void search(keep).catch((e) => (console.error(e), meet.say({ busy: false, msg: "The walks could not be worked out. Check your connection, then open this again.", found: [], picked: null })));
        return;
      }
    } else on = false;
    show();
    const now = m.picked ?? (m.on && !m.busy ? m.starts : null);
    if (now !== drawn || s.explode !== explode) {
      const key = m.picked ? spotKey(m.picked.place) : m.starts.map(startName).join(), fly = key !== flown;
      (drawn = now), (explode = s.explode), (flown = key);
      show();
      draw(fly);
    }
  }
  ui.subscribe(() => meet.get().on && sync());
  meet.subscribe(sync);
  reach.subscribe(show);
}
