// Walk-in floor tracking in the page: GPS fixes and motion samples into floorTrack.ts and reckon.ts, the result onto the
// map and the overlay, and the ?dev recorder. Starts with the Locate me tap.
import type { Built, CampusScene } from "../../campus/scene";
import { latLonToWorld } from "../../campus/model.ts";
import { download, recorder } from "../../dev/record.ts";
import { navGraph } from "../../route/graphs.ts";
import { ui, type Spot as Place } from "../../ui/store.ts";
import { floorText, floorTracker, inRing, outgrown, ringDist, trackBuilding, type TrackBuilding, type TrackState } from "./floorTrack.ts";
import { inBox, onPosition, position, reckoned, type Box, type Position } from "./gps.ts";
import { watchHeading } from "./heading.ts";
import { motionDetector, watchMotion } from "./motion.ts";
import { nearestNode, reckoner, reckonGraph, STEP_M, type ReckonGraph, type Spot } from "./reckon.ts";

interface Hooks {
  select(id: string, frame: boolean): void;
  showFloor(floorId: string): void;
  /** The you-are-here dot's height: a floor's world y, or null for the ground. */
  setLevel(y: (() => number) | null): void;
}

/** data/osm.json (scripts/fetch_osm.py): OpenStreetMap footprints, [lat, lon] rings. */
type Rings = Record<string, { ring: [number, number][] }>;

const PRELOAD_M = 150; // fetch a building's graph once a fix is this close, well before the user reaches its door
const RETRY_MS = 10_000; // a building whose download dropped can be asked for again this much later
const STEPS_MS = 120_000; // steps kept: a walk in is noticed some fixes after the door, and replayed from the last outdoor fix
const STAIR_M = 8; // a stair bout moves the reckoned spot to a stair this close to it (plus its own error)
const HERE_M = 30; // "I'm here" starts at the graph node this close to the place
const PIN_M = 2; // how far from the place an "I'm here" with no floor may be
const FAR_FIXES = 3, FAR_MS = 10_000; // this many fixes over this long, each too far from the reckoned spot: the spot is wrong

/** Footprint in world metres: the OSM outline, else the layout box (the Craigie Hall wings have no OSM way of their own). */
function footprint(b: Built, rings: Rings): [number, number][] {
  const r = rings[b.id]?.ring;
  if (r) return r.map(([lat, lon]) => latLonToWorld(lat, lon));
  const [x, z] = b.entry.center, [w, d] = [b.entry.size[0] / 2, b.entry.size[1] / 2];
  return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
}

export function floorWatch(campus: CampusScene, hooks: Hooks) {
  const tracked = new Map<string, TrackBuilding>();
  const graphs = new Map<string, ReckonGraph>();
  const asked = new Map<string, Promise<void>>();
  let tracker = floorTracker(() => tracked.values());
  const rec = recorder();
  let box: Box | null = null;
  let osm: Promise<Rings | null> | null = null;
  let motion = "off";
  let state = tracker.state;
  /** Building and floor last put on the map, so a fix that changes nothing leaves the user's own picks alone. */
  let shown = "";
  let started = false, stopFixes = () => {};
  /** Dead reckoning in a building (reckon.ts), from the door walked in by or an "I'm here"; null: the dot is the raw fix. */
  let reck: { building: string; r: ReturnType<typeof reckoner> } | null = null;
  /** "I'm here" at a place with no floor: the dot stays there, each step making it less sure, until fixes know better
   *  (outgrown, bound). Fixes do not reach the tracker meanwhile: a poor one by a wall would put the user inside.
   *  shortcut: with GPS blocked nothing ends it, end it at some radius if people walk on with a stale dot. */
  let pin: { x: number; z: number; accuracy: number } | null = null;
  let entry = tracker.entry;
  /** Recent steps, [performance.now() ms, gyro yaw], and the latest compass heading. */
  let steps: [number, number | null][] = [];
  let compass: number | null = null;
  /** "I'm here" taps so far: one still loading its building gives way to a later one. */
  let marks = 0;
  /** Fixes in a row too far from the reckoned spot, and when the first came. */
  let far = 0, farSince = 0;

  const gps = (patch: Partial<ReturnType<typeof ui.get>["gps"]>) => ui.set({ gps: { ...ui.get().gps, ...patch } });
  const devText = () => {
    const s = state, at = pin ?? reck?.r.spot();
    return `${s.kind}${s.kind === "indoor" ? ` ${s.floor ?? "?"} ${s.confidence} [${s.candidates.join(" ")}]` : ""} · motion ${motion} · ${
      at ? `${pin ? "pinned" : "reckoned"} ${at.x.toFixed(1)}, ${at.z.toFixed(1)} ±${at.accuracy.toFixed(1)} m` : "not reckoned"}`;
  };

  const rings = () => (osm ??= fetch("/osm.json").then((r) => r.json()).then((d) => d.buildings as Rings).catch(() => (osm = null)));

  /** A building's footprint, floors and graph into the tracker and the reckoner, once; what did not download is left out until it is asked for again. */
  function load(b: Built) {
    const had = asked.get(b.id);
    if (had) return had;
    const floors = b.floors.map((f) => ({ id: f.id, order: f.order, y: f.y }));
    const p = Promise.all([rings(), navGraph(b.id).catch(() => undefined)]).then(([rings, g]) => {
      if (!rings || !g) setTimeout(() => asked.delete(b.id), RETRY_MS);
      tracked.set(b.id, trackBuilding(b.id, footprint(b, rings ?? {}), floors, g));
      if (g) graphs.set(b.id, reckonGraph(g));
    });
    asked.set(b.id, p);
    return p;
  }

  /** Main-campus buildings near a point. */
  const around = (p: { x: number; z: number }) => [...campus.buildings()].filter((b) => {
    const [x, z] = b.entry.center;
    return box && inBox(box, x, z) && Math.hypot(p.x - x, p.z - z) - Math.max(...b.entry.size) / 2 <= PRELOAD_M;
  });

  function preload(p: Position) {
    for (const b of around(p)) {
      if (asked.has(b.id)) continue;
      // the fix that asked for it was placed before it loaded; a ?dev fake fix never comes again to correct that
      load(b).then(() => {
        const last = position();
        if (last && !pin) apply(tracker.fix(last));
      });
    }
  }

  /** The reckoned or pinned spot onto the map, or (null) that is over: the dot goes back to the raw fix. */
  function spot(s: Omit<Spot, "floorId"> | null) {
    if (!s) reck = pin = null;
    far = 0;
    reckoned(s);
    if (s) rec.add("reckon", performance.now(), s);
    gps({ track: devText() });
  }

  /** Walked in by a known door: reckon from it, replaying the steps taken since the outdoor fix that named the door. */
  function walkIn(e: NonNullable<typeof entry>) {
    const g = graphs.get(e.building), door = g?.at.get(e.node);
    if (!g || !door) return;
    const r = reckoner(g);
    // the fix was up to its accuracy from where the user stood, so the count of steps up to the door is that far out too
    r.start(e.node, Math.max(2, e.fix.accuracy));
    const outside = Math.round(Math.hypot(door.x - e.fix.x, door.z - e.fix.z) / STEP_M);
    let s = r.spot();
    for (const [, yaw] of steps.filter(([t]) => t >= e.fix.timestamp - performance.timeOrigin).slice(outside)) s = s && r.step(yaw, null);
    reck = s && { building: e.building, r };
    spot(s);
  }

  function apply(s: TrackState) {
    if (s === state) return;
    state = s;
    rec.add("state", performance.now(), { state: s });
    if (tracker.entry !== entry) (entry = tracker.entry), entry && walkIn(entry);
    else if (reck && (s.kind !== "indoor" || s.building !== reck.building)) spot(null);
    // another floor with no ride to say by which shaft (iOS said so): where on it is not known
    else if (reck && s.kind === "indoor" && s.floor && s.floor !== reck.r.spot()?.floorId) spot(null);
    gps({ floor: floorText(s, (id) => campus.floor(id)?.level ?? id), track: devText() });
    const f = s.kind === "indoor" && s.floor ? campus.floor(s.floor) : undefined;
    hooks.setLevel(f ? () => campus.y(f) : null);
    const key = s.kind === "indoor" ? `${s.building} ${s.floor}` : "";
    if (s.kind === "indoor" && key !== shown) {
      hooks.select(s.building, false);
      if (s.floor) hooks.showFloor(s.floor);
    }
    shown = key;
  }

  /** An indoor fix cannot place the user, but it bounds them: outside twice its radius (about 95%) plus the spot's own. */
  function bound(p: Position) {
    const s = pin ?? reck?.r.spot();
    if (!s || Math.hypot(p.x - s.x, p.z - s.z) <= 2 * p.accuracy + s.accuracy) return void (far = 0);
    if (!far++) farSince = p.timestamp;
    if (far >= FAR_FIXES && p.timestamp - farSince >= FAR_MS) spot(null);
  }

  const onCompass: Parameters<typeof watchHeading>[0] = (deg, e) => {
    compass = deg;
    rec.add("compass", e.timeStamp, { deg, alpha: e.alpha, beta: e.beta, gamma: e.gamma, absolute: e.absolute, accuracy: e.webkitCompassAccuracy ?? null });
  };

  /** From the Locate me tap: iOS asks for motion permission only inside a gesture. */
  function start() {
    if (started) return;
    started = true;
    const det = motionDetector({
      ride(m) {
        rec.add("ride", performance.now(), { m });
        const s = tracker.ride(m, reck?.r.spot() ?? undefined), floor = s.kind === "indoor" ? s.floor : null;
        // the spot rides with the user, to the elevator's stop on the new floor; none near it: lost
        if (reck && floor && floor !== reck.r.spot()?.floorId) spot(reck.r.climb(floor, "elevator"));
        apply(s);
      },
      stairs() {
        rec.add("stairs", performance.now(), {});
        const at = reck?.r.spot();
        // on a stair the counted steps were not walked along a corridor: back to the stair. Away from one, the bout was
        // more likely a turn in a corridor, and the spot stays; the tracker is told either way
        const s = reck && at && reck.r.climb(at.floorId, "stair", STAIR_M + at.accuracy);
        if (s) spot(s);
        apply(tracker.stairs(at ?? undefined));
      },
      step(t, yaw) {
        steps.push([t, yaw]);
        while (steps[0][0] < t - STEPS_MS) steps.shift();
        rec.add("step", t, { yaw });
        if (reck) spot(reck.r.step(yaw, compass));
        else if (pin) (pin.accuracy += STEP_M), spot(pin);
      },
    });
    // denied: the entry floor still works, it just never changes
    watchMotion((s) => (rec.add("motion", s.t, s), det.sample(s))).then((ok) => ((motion = ok ? "on" : "off"), gps({ track: devText() })));
    watchHeading(onCompass);
    stopFixes = onPosition((p) => {
      preload(p);
      rec.add("fix", performance.now(), p);
      if (pin && outgrown(pin, p)) spot(null);
      if (!pin) apply(tracker.fix(p));
      bound(p);
      if (rec.count !== null) gps({ rec: rec.count });
    });
  }

  /** Location is off (here.ts off()): the floor and the reckoned spot are forgotten, and the next start() knows nothing. */
  function stop() {
    if (!started) return;
    started = false;
    stopFixes();
    marks++;
    reck = pin = compass = null;
    far = 0;
    steps = [];
    tracker = floorTracker(() => tracked.values());
    (state = tracker.state), (entry = tracker.entry), (shown = "");
    hooks.setLevel(null);
  }

  /** "I'm here" at a place with no floor known, outdoors or in. */
  async function stand({ x, z }: { x: number; z: number }) {
    marks++;
    start();
    rec.add("mark", performance.now(), { building: null, floorId: null, x, z, spot: pin ?? reck?.r.spot() ?? null, fix: position() });
    spot(null);
    const mine = (pin = { x, z, accuracy: PIN_M });
    spot(mine);
    await Promise.all(around(mine).map(load)); // their footprints say whether it is inside one
    if (pin === mine) apply(tracker.stand({ x, z, accuracy: PIN_M, timestamp: Date.now(), floorLevel: null }));
  }

  return {
    /** Latest tracker state: the building and floor when indoors. */
    state: () => state,
    /** The main campus building the user walked into, else the one this point is in or nearest to. */
    async nearest(x: number, z: number): Promise<Built | undefined> {
      const all = [...campus.buildings()].filter((b) => box && inBox(box, ...b.entry.center)), known = await rings(), now = state;
      const off = (b: Built) => { const ring = footprint(b, known ?? {}); return inRing(ring, x, z) ? 0 : ringDist(ring, x, z); };
      return (now.kind === "indoor" && all.find((b) => b.id === now.building)) || all.map((b) => ({ b, m: off(b) })).sort((a, b) => a.m - b.m)[0]?.b;
    },
    setCampus(b: Box) {
      box = b;
    },
    start,
    stop,
    /** "I'm here" on a room or a place (from the tap, for the motion permission): that floor for sure, and reckoning from
     *  the graph node nearest it; with no floor known, only the position (stand). In a recording it is the ground truth:
     *  what the spot and the fix said is kept with it. */
    async here(place: Place) {
      if ("kind" in place && !place.floorId) return stand(place);
      const room = "kind" in place ? null : campus.resolve(place);
      const at = room ? { b: room[0], floorId: room[1].id, x: room[2][1], z: room[2][2] }
        : "kind" in place && place.floorId ? { b: campus.buildingOf(place.floorId), floorId: place.floorId, x: place.x, z: place.z } : null;
      if (!at?.b) return;
      const { b, floorId, x, z } = at, mine = ++marks;
      start();
      rec.add("mark", performance.now(), { building: b.id, floorId, x, z, spot: pin ?? reck?.r.spot() ?? null, fix: position() });
      spot(null);
      await load(b);
      if (mine !== marks) return;
      apply(tracker.place(b.id, floorId));
      const g = graphs.get(b.id), n = g && nearestNode(g, floorId, x, z, HERE_M);
      if (!g || !n) return;
      const r = reckoner(g), ways = g.out.get(n)!;
      // a room's own node hangs off its door: the user reading the room number stands at the door
      const from = ways.length === 1 ? ways[0].to : n, p = g.at.get(from)!;
      reck = { building: b.id, r };
      spot(r.start(from, Math.max(2, Math.hypot(p.x - x, p.z - z))));
    },
    /** ?dev: start recording, or stop and download. */
    record() {
      if (rec.count === null) return rec.start(), gps({ rec: 0 });
      download(rec.stop());
      gps({ rec: null });
    },
  };
}
