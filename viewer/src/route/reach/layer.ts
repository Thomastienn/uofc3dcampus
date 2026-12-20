// The reach map on the map: the walking graph's lines within the slider's minutes of the picked place, coloured by the minutes
// there. One search (search.ts) per place, route preference or pace; the slider only moves a uniform.
import * as THREE from "three";
import type { CampusScene } from "../../campus/scene";
import { eta, stateAt, type OpenState } from "../../campus/facts/hours/closed";
import { hoursOf, routeClock } from "../../campus/facts/hours/spotHours";
import { fastestOutdoor } from "../prefs";
import { routeWeather } from "../../life/hooks";
import type { Stage } from "../../stage";
import { ui, type Spot } from "../../ui/store";
import type { navigator, Place } from "../nav";
import { BANDS, reach, REACH_MAX } from "./live";
import { buildingsReached, reachFrom, reachMinutes, stretches, upTo, type Stretch } from "./search";

const LIFT = 0.5; // m over the floor or ground, as the route line
/** A place this far (m) from any walkway or corridor is not on the graph: no walk is claimed from it. Every stop, station and
 *  car park is nearer than 40 m. */
const OFF_GRAPH = 50;
/** Line widths (px): the colour, and the white under it that parts it from dark ground and night; up to twice that close by,
 *  from this camera height (m) down. */
const WIDTH = 2, CASING = 3.5, CLOSE = 300;
const FRAME_M = 1800; // a 10 minute walk each way

/** Each instance is a walk from a to b, minute span.x to span.y, cut short where the slider's minutes run out. */
const VERTEX = `
attribute vec3 a, b;
attribute vec2 span;
uniform float limit, width;
uniform vec2 screen;
varying float minute;
void main() {
  float done = clamp((limit - span.x) / max(span.y - span.x, 1e-6), 0.0, 1.0);
  vec4 p = modelViewMatrix * vec4(a, 1.0), q = modelViewMatrix * vec4(mix(a, b, done), 1.0);
  vec2 times = vec2(span.x, mix(span.x, span.y, done));
  float near = -0.1;
  if (limit < span.x || (p.z > near && q.z > near)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (p.z > near) { float k = (near - p.z) / (q.z - p.z); p = mix(p, q, k); times.x = mix(times.x, times.y, k); }
  else if (q.z > near) { float k = (near - p.z) / (q.z - p.z); q = mix(p, q, k); times.y = mix(times.x, times.y, k); }
  p = projectionMatrix * p; q = projectionMatrix * q;
  vec2 along = (q.xy / q.w - p.xy / p.w) * screen;
  along = length(along) > 1e-4 ? normalize(along) : vec2(1.0, 0.0);
  // half a width longer at both ends, so bends have no gaps
  vec2 off = along * (position.x * 2.0 - 1.0) + vec2(-along.y, along.x) * position.y;
  gl_Position = position.x > 0.5 ? q : p;
  gl_Position.xy += off * width / screen * gl_Position.w;
  minute = position.x > 0.5 ? times.y : times.x;
}`;
const FRAGMENT = `
uniform vec3 colors[${BANDS.length}];
uniform float tos[${BANDS.length}];
varying float minute;
void main() {
  vec3 c = colors[${BANDS.length - 1}];
  for (int i = ${BANDS.length - 2}; i >= 0; i--) if (minute <= tos[i]) c = colors[i];
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** look: frame a spot, `size` m across. */
export function reachLayer({ scene, redraw }: Pick<Stage, "scene" | "redraw">, campus: CampusScene, finder: () => Promise<ReturnType<typeof navigator>>,
  navPlace: (s: Spot) => Place | null, look: (at: THREE.Vector3, size: number, ms: number) => void) {
  const limit = { value: 0 }, screen = { value: new THREE.Vector2() }, tos = { value: BANDS.map((b) => upTo(b.to)) };
  const line = (width: number, colors: THREE.Color[], order: number) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { limit, screen, tos, width: { value: width }, colors: { value: colors } } }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.onBeforeRender = (_r, _s, camera) => {
      screen.value.set(innerWidth, innerHeight);
      mesh.material.uniforms.width.value = width * Math.max(1, Math.min(2, CLOSE / camera.position.y));
    };
    return mesh;
  };
  const casing = line(CASING, BANDS.map(() => new THREE.Color(0xffffff)), 7), color = line(WIDTH, BANDS.map((b) => new THREE.Color(b.color)), 8);
  const group = new THREE.Group().add(casing, color);
  group.name = "reach";
  group.visible = false;
  scene.add(group);

  /** The walks found, farthest first so the nearest are drawn on top, with the nodes they join. */
  let walks: Stretch[] = [], nodes: Parameters<CampusScene["nodeY"]>[0][] = [];
  /** The lines at the current floor spacing; of the open building only the shown floor. */
  function draw() {
    const { floor } = ui.get(), b = floor?.split("/")[0];
    const other = (id: string) => !!floor && id !== floor && id.split("/")[0] === b;
    const seen = walks.filter((w) => !other(nodes[w.a].floorId) && !other(nodes[w.b].floorId));
    const a = new Float32Array(seen.length * 3), z = new Float32Array(seen.length * 3), span = new Float32Array(seen.length * 2);
    const point = (w: Stretch, t: number): [number, number, number] => {
      const p = nodes[w.a], q = nodes[w.b], y = campus.nodeY(p);
      return [p.point[0] + (q.point[0] - p.point[0]) * t, y + (campus.nodeY(q) - y) * t + LIFT, p.point[1] + (q.point[1] - p.point[1]) * t];
    };
    seen.forEach((w, i) => (a.set(point(w, w.at), i * 3), z.set(point(w, w.till), i * 3), span.set([w.from, w.to], i * 2)));
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 3));
    g.setAttribute("b", new THREE.InstancedBufferAttribute(z, 3));
    g.setAttribute("span", new THREE.InstancedBufferAttribute(span, 2));
    g.instanceCount = seen.length;
    color.geometry.dispose();
    color.geometry = casing.geometry = g;
    redraw();
  }

  let run = 0;
  async function search(from: Spot) {
    const t = ++run;
    const say = (msg: string) => ((walks = []), draw(), reach.say({ busy: false, msg, buildings: [] }));
    if ("kind" in from && from.within && !from.floorId) return say("Only this place's building is known, not its spot in it, so walks from it cannot be timed. Pick a room there instead.");
    const at = navPlace(from);
    if (!at) return say("That room is not loaded yet.");
    reach.say({ busy: true, msg: "", buildings: [] });
    await new Promise((r) => setTimeout(r)); // the panel shows first, and a burst of changes is one search
    if (t !== run) return;
    const find = await finder().catch(() => null);
    if (t !== run) return;
    const t0 = performance.now(), { prefs, pace, outdoorMode } = ui.get(), p = find?.prices(at, prefs), near = p?.nodes[p.s].point;
    if (!p || !near || Math.hypot(near[0] - at.x, near[1] - at.z) > OFF_GRAPH) return say("No mapped walkway or corridor is near this place, so walks from it cannot be timed.");
    const leave = routeClock(), now = new Map<string, OpenState>();
    const closedAt = (b: string, meters: number, seconds: number) => {
      const s = now.get(b) ?? stateAt(hoursOf(b), leave), there = eta(leave, { meters, seconds }, pace);
      now.set(b, s);
      return (s.until && there >= s.until ? stateAt(hoursOf(b), there) : s).state === "closed";
    };
    const r = reachFrom(p, closedAt), slip = outdoorMode === "fastest" ? fastestOutdoor(routeWeather()) : 0, min = reachMinutes(r, pace, slip);
    walks = stretches(r, min, pace, slip).filter((w) => w.from < upTo(REACH_MAX)).sort((x, y) => y.from - x.from);
    nodes = p.nodes;
    if (!walks.length) return say("No mapped walkway or corridor leads on from this place.");
    draw();
    performance.measure("reach search", { start: t0 });
    reach.say({ busy: false, msg: "", buildings: buildingsReached(r, min) });
  }

  /** What the lines were last found for, and drawn for. */
  let was = reach.get().from, found = "", place = ui.get().place, shown = "";
  let facts = ui.get().facts;
  function sync() {
    const s = ui.get();
    if (reach.get().from && (s.route || s.shown)) return reach.close(); // their lines and pins take the map
    if (s.place !== place) {
      place = s.place;
      if (place && reach.get().from) return reach.open(place);
    }
    const { from, max } = reach.get(), opened = from && !was;
    // buildings: more may come in after it was opened
    const asks = JSON.stringify([s.prefs, s.pace, s.icy, s.outdoorMode, s.buildings.length]), draws = `${s.floor} ${s.explode}`;
    if (from && (from !== was || asks !== found || s.facts !== facts)) (was = from), (found = asks), (facts = s.facts), (shown = draws), void search(from);
    else if (from && draws !== shown) (shown = draws), draw();
    else if (!from && was) (was = null), run++, (walks = []), draw();
    if (opened) {
      const p = navPlace(from);
      if (p) look(new THREE.Vector3(p.x, campus.nodeY({ id: "", floorId: p.floorId, kind: "space", point: [p.x, p.z] }), p.z), FRAME_M, 1200);
    }
    const visible = !!from && !s.explore; // at eye level the lines would show through every wall
    if (visible !== group.visible || limit.value !== upTo(max)) (group.visible = visible), (limit.value = upTo(max)), redraw();
  }
  ui.subscribe(() => (reach.get().from || ui.get().place !== place) && sync());
  reach.subscribe(sync);
}
