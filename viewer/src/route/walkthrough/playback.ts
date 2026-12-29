// Route playback: the walk-through along a found route, its marker, readout and minimap, and the route views' scene side.
import * as THREE from "three";
import type { NavNode } from "../../../../schema/floorplan";
import { SHELL_H, WALL_H } from "../../campus/building";
import { CEILING } from "../../explore/indoor/surfaces/slabs";
import type { Built, BuiltFloor, CampusScene } from "../../campus/scene";
import { free, type Mode } from "../../camera/camera";
import type { cameraModes } from "../../camera/cameraModes";
import { EYE } from "../../camera/walkView";
import type { walkClip } from "../../interior/walkClip";
import type { Stage } from "../../stage";
import { ui, type View } from "../../ui/store";
import { screenRotation, sizeSprite } from "../../map/location/heading";
import { setIndoors } from "../../life/hooks";
import { walkInside } from "./inside";
import type { minimap } from "./minimap";
import { routeFloors } from "./open";
import { climbs } from "../line/climb";
import type { router } from "../route";
import { heading, storey, track, type Track } from "./walk";

const WALK_SPEED = 5.6; // m/s: 1× playback, 4× an average walking pace (1.4 m/s) so a preview does not drag
const SPEEDS = [0.5, 1, 2, 4, 8];
/** m along the route, either way: a building the route enters or leaves within this opens beside the walker's in follow view, so a crossing shows both, and loads ahead in walk view. */
const NEAR = 40;

/** Preview walker: a white puck, like the map's chips, holding a walker-blue arrow (Lucide navigation-2) that points along the route.
 * The reverse of the GPS dot (blue disc, white ring), so a preview never reads as the real position. */
function previewMarker(yaw: () => number) {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }); // 128: sharp on 3x phone screens
  const g = c.getContext("2d")!;
  Object.assign(g, { shadowColor: "#0000004d", shadowBlur: 10, fillStyle: "#fff" }); // no shadow offset: the texture turns with the arrow
  g.arc(64, 64, 44, 0, 2 * Math.PI);
  g.fill();
  g.shadowColor = "transparent";
  g.translate(64, 64);
  g.scale(2.9, 2.9);
  g.translate(-12, -12.5); // navigation-2's 24-unit box, centred on the puck
  g.beginPath();
  g.moveTo(12, 2);
  g.lineTo(19, 21);
  g.lineTo(12, 17);
  g.lineTo(5, 21);
  g.closePath();
  Object.assign(g, { fillStyle: "#1d4ed8", strokeStyle: "#1d4ed8", lineWidth: 2, lineJoin: "round" });
  g.fill();
  g.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  s.renderOrder = 11; // over the route line
  // yaw faces (-sin, -cos) in x, z, so its compass heading is -yaw; re-aimed every frame as the camera orbits
  s.onBeforeRender = (_r, _s, camera) => {
    sizeSprite(s, camera, 0.03); // the puck about 18 px across on a 900 px tall view
    s.material.rotation = screenRotation(camera, s.position, THREE.MathUtils.radToDeg(-yaw()));
  };
  return s;
}

/** What playback drives: the camera, route line, minimap and walk cut-aways, and the map's selection. */
interface PlaybackHooks {
  cam: ReturnType<typeof cameraModes>;
  route: ReturnType<typeof router>;
  mini: ReturnType<typeof minimap>;
  clip: ReturnType<typeof walkClip>;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  /** renew: the shadow map even when no exterior changed (a crossing's call passes false). */
  showExteriors(renew?: boolean): void;
  /** A building's floors, fetched (once). */
  fill(b: Built): Promise<void>;
  /** Draw a floor's plan ahead of showing it (campus/plan/plans.ts); null drops it. */
  prepareFloor(f: BuiltFloor | null): void;
}

/** Route view (walk, follow or map) a camera mode shows. */
const viewOf = (m: Mode): View => (m === "walk" || m === "follow" ? m : "map");

export function playback(st: Stage, campus: CampusScene, { cam, route, mini, clip, ...hooks }: PlaybackHooks) {
  const { scene, labels, redraw } = st;
  /** Playback speed, a multiple of WALK_SPEED; kept across walks. */
  let speed = 1;
  /** Route being played back: its nodes and track, metres walked, the route's heading and the user's look offset (turn, pitch). */
  let walk: { nodes: NavNode[]; meters: number; track: Track; s: number; playing: boolean; yaw: number; turn: number; pitch: number; eye: number } | null = null;
  /** The way's buildings show their floors, the walker's own selected: in follow view, and on the 2D map, where the line would run over roofs.
   *  `shown`: what was last shown so; `back`: the pick before it, to give back after. */
  let opened: { shown: string; back: { b: string | null; f: string } } | null = null;
  /** 2D: the floor each building of the route shows (open.ts), and the path node it was worked out at. */
  let floors = new Map<Built, BuiltFloor>(), floorsAt = -1;
  /** Building the walker is in ("" outside); its exterior is hidden in walk view. */
  let walkIn = "";
  /** Other buildings the route passes within NEAR m of the walker: opened with walkIn in follow view. */
  let near = new Set<string>();

  /** Walk view's finished rooms; the models around them follow once they are drawn. */
  const inside = walkInside(st, { campus, clip, fill: hooks.fill }, () => {
    hooks.showExteriors(false);
    if (walk) clip.facade(cam.mode === "walk" && !inside.open() ? campus.floor(floorAt()) : undefined);
    if (walk && cam.mode === "walk" && inside.open()) slopes(true), place(); // the eye onto the floor that came
    redraw();
  });
  /** The floor walk view is on, "" outdoors: up a stair it changes halfway, and at an exit's door. */
  const floorAt = () => {
    const { p, i } = walk!.track.at(walk!.s);
    return storey(walk!.nodes, i, p[1], (id) => { const f = campus.floor(id); return f && campus.y(f); });
  };

  /** The buildings open beside the walker's, for campus.showFloor: on 2D all the route's, at its floors; else those near, cut level with the walker. */
  const open = (): Map<Built, BuiltFloor | undefined> =>
    !opened ? new Map() : ui.get().topDown ? floors : new Map([...near].flatMap((id) => { const b = campus.get(id); return b ? [[b, undefined] as const] : []; }));

  /** Open the way's buildings, or close them and give the pick before back, as the view now asks. */
  function setOpen() {
    const on = !!walk && (cam.mode === "follow" || (free(cam.mode) && ui.get().topDown));
    if (on === !!opened) return;
    if (on) return void (opened = { shown: "", back: { b: campus.current?.id ?? null, f: ui.get().floor ?? "" } });
    const { back } = opened!;
    opened = null;
    hooks.select(back.b, false);
    if (back.f) hooks.showFloor(back.f);
  }
  let was2D = ui.get().topDown;
  ui.subscribe(() => {
    if (was2D === (was2D = ui.get().topDown) || !walk) return;
    if (opened) opened.shown = ""; // follow view: from the buildings near to all of the route's, or back
    setOpen();
    place();
  });

  /** Walker: the preview chevron. */
  const marker = previewMarker(() => walk?.yaw ?? 0);
  /** Walk readout for the overlay; place() refreshes it every frame of playback. */
  const walkUI = (patch: Partial<NonNullable<ReturnType<typeof ui.get>["walk"]>>) => {
    const w = ui.get().walk;
    if (w) ui.set({ walk: { ...w, ...patch } });
  };
  const nextSpeed = () => ((speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]), walkUI({ speed }));

  const stageOf = (n: NavNode) => ({ b: campus.buildingOf(n.floorId)?.id ?? "", level: campus.floor(n.floorId)?.level ?? "" });

  function startWalk(nodes: NavNode[], meters: number) {
    inside.leave(); // another route cuts other openings
    const t = track(nodes.map((n) => [n.point[0], campus.nodeY(n), n.point[1]]));
    walk = { nodes, meters, track: t, s: 0, playing: false, yaw: heading(t, 0) ?? 0, turn: 0, pitch: 0, eye: 0 };
    ui.set({ walk: { playing: false, s: 0, max: t.length, cum: t.cum, speed, view: "map", here: stageOf(nodes[0]), walked: 0, meters, live: false } });
    mini.view("map");
    scene.add(marker);
    setPlaying(false);
    floorsAt = -1;
    setOpen();
    place();
  }

  function endWalk() {
    if (!walk) return;
    cam.go("map");
    walk = null;
    setOpen();
    near = new Set();
    hooks.prepareFloor(null);
    marker.removeFromParent();
    mini.view(null);
    ui.set({ walk: null });
  }

  function setPlaying(on: boolean) {
    if (!walk) return;
    if (on && walk.s >= walk.track.length) walk.s = 0; // at the end: play again from the start
    walk.playing = on;
    walkUI({ playing: on });
  }

  /** Advance playback by dt seconds; capped so a tab coming back from the background does not jump. */
  function play(dt: number) {
    const w = walk!;
    w.s = Math.min(w.track.length, w.s + Math.min(dt, 0.5) * WALK_SPEED * speed);
    if (w.s >= w.track.length) setPlaying(false);
    place();
  }

  /** Route line and walk track again at the current floor spacing (a scale would also stretch the ground heights). */
  function restack() {
    if (!walk) return;
    route.restack();
    const t = track(walk.nodes.map((n) => [n.point[0], route.height(n), n.point[1]]));
    walk.s *=t.length / (walk.track.length || 1);
    walk.track = t;
    walkUI({ max: t.length, cum: t.cum });
  }

  let sloped = false;
  /** Lay the route on the floors' slopes: walk view's finished floors have them, the map's plans are flat. */
  function slopes(on: boolean) {
    if (on === sloped) return;
    route.slopes((sloped = on) ? inside.slope : null);
    restack();
  }

  let tall = false;
  /** Room walls (baked 0..WALL_H) rise to the shell's height in walk view, so rooms and corridors close in at eye level. */
  function walls() {
    const h = (tall ? SHELL_H : WALL_H) / 2;
    for (const b of campus.buildings()) b.group.traverse((o) => o.name === "wall" && (o.position.y = o.scale.y = h));
  }

  /** Route side of a camera mode step: walls, route line, labels, exteriors and the follow view's floor pick. */
  function viewChanged(from: Mode, to: Mode) {
    const v = viewOf(to), human = v === "walk";
    if (!walk || viewOf(from) === v) return;
    setOpen();
    walk.turn = walk.pitch = 0;
    if (!human) inside.leave(), slopes(false);
    tall = human;
    walls();
    route.depthTest(human); // over walls on the map; behind them at eye level
    walkUI({ view: v });
    mini.view(v);
    labels.domElement.classList.toggle("looking", human);
    hooks.showExteriors();
    place();
  }

  /** Put the marker (map view) at the walked distance, or open the walk view's door and facade; update the readout and minimap. */
  let readoutAt = 0;
  function place() {
    if (!walk) return;
    const { p: [x, y, z], i } = walk.track.at(walk.s);
    walk.yaw = heading(walk.track, walk.s) ?? walk.yaw;
    const human = cam.mode === "walk"; // its camera follows in the next frame (see routeViews)
    marker.position.set(x, y + 1.2, z);
    marker.visible = !human;
    const n = walk.nodes[i], at = human ? floorAt() : n.floorId, b = campus.buildingOf(at), bid = b?.id ?? "", f = campus.floor(at);
    // on a stair the eye stays between the floor and the ceiling of the storey drawn: only one is
    const [low, high] = n.kind === "elevator" ? [EYE, EYE] : [0.4, CEILING - 0.25]; // riding, it stays at the height of someone standing
    // over a link the slope drawn, not the straight line between the route's points
    const m = walk.nodes[i + 1] ?? n, flat = human && f && inside.open(at) && !climbs(n, m) && n.kind !== "exit" && m.kind !== "exit";
    const base = f ? campus.y(f) + (inside.open(at) ? inside.slope(at, x, z) : 0) : 0;
    walk.eye = flat ? base + EYE : human && f ? THREE.MathUtils.clamp(y + EYE, base + low, base + high) : y + EYE;
    // the map looks down into the walker's floor: their building selected (its exterior off) and the floors above cut away
    if (opened) {
      if (ui.get().topDown && floorsAt !== i) {
        floorsAt = i;
        floors = new Map([...routeFloors(walk.nodes.map((o) => o.floorId), i, (id) => campus.floor(id) && campus.buildingOf(id)!.id)].map(([o, id]) => [campus.get(o)!, campus.floor(id)!]));
      }
      const shown = [n.floorId, ...(ui.get().topDown ? [...floors.values()].map((o) => o.id) : [])].join();
      if (shown !== opened.shown) {
        opened.shown = shown;
        if (!b || campus.current !== b) hooks.select(b ? bid : null, false);
        else hooks.showExteriors(false);
        if (b) hooks.showFloor(n.floorId);
      }
    }
    clip.door(walk.nodes, human ? new THREE.Vector3(x, walk.eye, z) : null);
    const ahead = new Set<string>();
    let next = ""; // the next floor the route reaches within NEAR m
    for (let k = walk.track.at(walk.s - NEAR).i, end = walk.track.at(walk.s + NEAR).i + 1; k <= end && k < walk.nodes.length; k++) {
      const id = walk.nodes[k].floorId, o = campus.buildingOf(id)?.id;
      if (o && o !== bid) ahead.add(o);
      const passing = human && walk.nodes[k].kind === "elevator" && walk.nodes[k + 1]?.kind === "elevator"; // a floor the ride goes past
      if (k > i && o && !next && id !== at && !passing) next = id;
    }
    // its plan drawn and uploaded now, so reaching it does not stall
    if (opened && next) hooks.prepareFloor(campus.floor(next) ?? null);
    if (human) void inside.show(f ? at : "", next, walk.nodes), inside.light(), clip.facade(inside.open() ? undefined : f);
    const nearMoved = ahead.size !== near.size || [...ahead].some((o) => !near.has(o));
    near = ahead;
    if (bid !== walkIn || nearMoved) {
      walkIn = bid;
      // follow view: cut the neighbours' upper floors away too (the cut-away alone: hooks.showFloor would redraw the plan)
      if (cam.mode === "follow" && !ui.get().topDown && nearMoved) campus.showFloor(n.floorId, open());
      if (human || cam.mode === "follow") hooks.showExteriors(false); // the same exteriors (near opened them): no shadow rebuild
    }
    // during playback the overlay re-renders at most every 100 ms, not every frame; play() stops before its last place(), so the end still shows
    if (!walk.playing || performance.now() - readoutAt >= 100) {
      readoutAt = performance.now();
      // the track also counts storey heights, the route's metres do not: report the route's, so both readouts agree
      walkUI({ s: walk.s, here: stageOf(n), walked: Math.round((walk.s / (walk.track.length || 1)) * walk.meters) });
    }
    mini.draw(walk.track, walk.nodes, x, z, i, human ? walk.yaw + walk.turn : walk.yaw);
    redraw();
  }

  // snow and rain stay out of rooms (life/nature/precip.ts): an opened building shows its floors roofless, and walk view inside one
  setIndoors(() => !!ui.get().building || (cam.mode === "walk" && !!walkIn));

  return {
    /** Route being walked, or null. */
    get current() { return walk; },
    /** Building the walker is in ("" outside). */
    get walkIn() { return walkIn; },
    /** The building walk view shows beside walkIn, across a link ("" for none). */
    get beside() { return inside.beside; },
    /** The route's buildings that show their floors, besides the selected one, for campus.showFloor; empty at eye level and on the 3D map. */
    open,
    start: startWalk,
    end: endWalk,
    setPlaying,
    place,
    restack,
    /** Wall heights again, for floors that loaded since the view changed. */
    walls,
    nextSpeed,
    /** Camera mode step: see viewChanged. */
    changed: viewChanged,
    /** Playback for a frame of dt seconds, while playing. */
    frame: (dt: number) => walk?.playing && play(dt),
    scrub: (s: number) => walk && ((walk.s = s), place()),
  };
}
