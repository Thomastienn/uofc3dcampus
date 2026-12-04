// Walk-in floor tracking in the page: GPS fixes and motion samples into floorTrack.ts, the result onto the map and the
// overlay, and the ?dev recorder. Starts with the Locate me tap.
import type { Built, CampusScene } from "../../campus/scene";
import { latLonToWorld } from "../../campus/model";
import { download, recorder } from "../../dev/record";
import { navGraph } from "../../route/route";
import { ui } from "../../ui/store";
import { floorText, floorTracker, trackBuilding, type TrackBuilding, type TrackState } from "./floorTrack";
import { inBox, onPosition, position, type Box, type Position } from "./gps";
import { motionDetector, watchMotion } from "./motion";

interface Hooks {
  select(id: string, frame: boolean): void;
  showFloor(floorId: string): void;
  /** The you-are-here dot's height: a floor's world y, or null for the ground. */
  setLevel(y: (() => number) | null): void;
}

/** data/osm.json (scripts/fetch_osm.py): OpenStreetMap footprints, [lat, lon] rings. */
type Rings = Record<string, { ring: [number, number][] }>;

const PRELOAD_M = 150; // fetch a building's graph once a fix is this close, well before the user reaches its door

/** Footprint in world metres: the OSM outline, else the layout box (the Craigie Hall wings have no OSM way of their own). */
function footprint(b: Built, rings: Rings): [number, number][] {
  const r = rings[b.id]?.ring;
  if (r) return r.map(([lat, lon]) => latLonToWorld(lat, lon));
  const [x, z] = b.entry.center, [w, d] = [b.entry.size[0] / 2, b.entry.size[1] / 2];
  return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
}

export function floorWatch(campus: CampusScene, hooks: Hooks) {
  const tracked = new Map<string, TrackBuilding>();
  const asked = new Set<string>();
  const tracker = floorTracker(() => tracked.values());
  const rec = recorder();
  let box: Box | null = null;
  let osm: Promise<Rings> = Promise.resolve({});
  let motion = "off";
  let state = tracker.state;
  /** Building and floor last put on the map, so a fix that changes nothing leaves the user's own picks alone. */
  let shown = "";
  let started = false;

  const gps = (patch: Partial<ReturnType<typeof ui.get>["gps"]>) => ui.set({ gps: { ...ui.get().gps, ...patch } });
  const devText = (s: TrackState) =>
    `${s.kind}${s.kind === "indoor" ? ` ${s.floor ?? "?"} ${s.confidence} [${s.candidates.join(" ")}]` : ""} · motion ${motion}`;

  /** Main-campus buildings near the fix: footprint, floors and graph into the tracker. */
  function preload(p: Position) {
    if (!box) return;
    for (const b of campus.buildings()) {
      const [x, z] = b.entry.center;
      if (asked.has(b.id) || !inBox(box, x, z) || Math.hypot(p.x - x, p.z - z) - Math.max(...b.entry.size) / 2 > PRELOAD_M) continue;
      asked.add(b.id);
      const floors = b.floors.map((f) => ({ id: f.id, order: f.order, y: f.y }));
      Promise.all([osm, navGraph(b.id).catch(() => undefined)])
        .then(([rings, g]) => {
          tracked.set(b.id, trackBuilding(b.id, footprint(b, rings), floors, g));
          // the fix that asked for it was placed before it loaded; a ?dev fake fix never comes again to correct that
          const last = position();
          if (last) apply(tracker.fix(last));
        });
    }
  }

  function apply(s: TrackState) {
    if (s === state) return;
    state = s;
    rec.add("state", performance.now(), { state: s });
    gps({ floor: floorText(s, (id) => campus.floor(id)?.level ?? id), track: devText(s) });
    const f = s.kind === "indoor" && s.floor ? campus.floor(s.floor) : undefined;
    hooks.setLevel(f ? () => campus.y(f) : null);
    const key = s.kind === "indoor" ? `${s.building} ${s.floor}` : "";
    if (s.kind === "indoor" && key !== shown) {
      hooks.select(s.building, false);
      if (s.floor) hooks.showFloor(s.floor);
    }
    shown = key;
  }

  return {
    /** Latest tracker state: the building and floor when indoors. */
    state: () => state,
    setCampus(b: Box) {
      box = b;
    },
    /** From the Locate me tap: iOS asks for motion permission only inside a gesture. */
    start() {
      if (started) return;
      started = true;
      osm = fetch("/osm.json").then((r) => r.json()).then((d) => d.buildings as Rings).catch(() => ({}));
      const det = motionDetector({
        ride: (m) => (rec.add("ride", performance.now(), { m }), apply(tracker.ride(m))),
        stairs: () => (rec.add("stairs", performance.now(), {}), apply(tracker.stairs())),
      });
      // denied: the entry floor still works, it just never changes
      watchMotion((s) => (rec.add("motion", s.t, s), det.sample(s))).then((ok) => ((motion = ok ? "on" : "off"), gps({ track: devText(state) })));
      onPosition((p) => {
        preload(p);
        rec.add("fix", performance.now(), p);
        apply(tracker.fix(p));
        if (rec.count !== null) gps({ rec: rec.count });
      });
    },
    /** ?dev: start recording, or stop and download. */
    record() {
      if (rec.count === null) return rec.start(), gps({ rec: 0 });
      download(rec.stop());
      gps({ rec: null });
    },
  };
}
