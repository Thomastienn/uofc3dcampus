// ?dev: window.cf, a console handle on the scene for devs and agents (eval "cf.stats()" from any browser tool).
// Every call returns plain JSON: eval cannot serialise three.js objects. `raw` is the escape hatch to the scene itself.
import * as THREE from "three";
import { findFloor } from "../camera/link";
import { latLonToWorld } from "../campus/model";
import type { CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { ui } from "../ui/store";

/** Camera pose: target x, z (world metres, x east, z south) and height y, distance (m), pitch above the horizon and
 *  bearing (compass degrees the camera faces, 0 north), in degrees. */
export interface View { x: number; z: number; y: number; dist: number; pitch: number; bearing: number }

interface Deps {
  campus: CampusScene;
  cam: { look(at: THREE.Vector3, size: number, ms?: number): void; go(m: string): void; readonly mode: string };
  exteriors: { visible(code: string): boolean };
  select(id: string | null): void;
  showFloor(floorId: string | null): Promise<void>;
  /** Route finder and walk-through (route/route.ts, route/walkthrough/playback.ts), for raw. */
  route: unknown;
  walker: unknown;
}

declare global {
  interface Window { cf?: ReturnType<typeof devApi> }
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const DEG = Math.PI / 180;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** After the next rendered frame once nothing loads (a building's floors, a plan, a quality switch) and no flight runs.
 *  Also gates the ready flag (main.ts), so a ?b or ?place fly-in has ended before it is set. */
export async function settled(st: Pick<Stage, "rendered">, cam: { readonly mode: string }) {
  while (ui.get().loading || ui.get().switching !== null || cam.mode === "flight") await sleep(100);
  await st.rendered();
}

/** The window.cf handle; `loaded` settles once loadCampus() has loaded the campus. */
export function devApi(st: Stage, loaded: Promise<unknown>, { campus, cam, exteriors, select, showFloor, route, walker }: Deps) {
  const { renderer, scene, camera, controls } = st;
  const { gpu } = ui.get();
  const building = (code: string) => [...campus.buildings()].find((b) => b.id === code);

  function view(): View {
    const t = controls.target, d = camera.position.clone().sub(t);
    return {
      x: r1(t.x), z: r1(t.z), y: r1(t.y), dist: r1(d.length()),
      pitch: r1(Math.atan2(d.y, Math.hypot(d.x, d.z)) / DEG), bearing: r1((Math.atan2(-d.x, d.z) / DEG + 360) % 360),
    };
  }

  /** Map view of x, z; walk and follow view keep their camera. */
  function look(x: number, z: number, { dist = 150, pitch = 52, bearing = 0, y = st.y(x, z) }: Partial<Omit<View, "x" | "z">> = {}) {
    const at = new THREE.Vector3(x, y, z), h = dist * Math.cos(pitch * DEG);
    cam.look(at, 1); // ends a flight or the drone, back to the map
    camera.position.set(x - h * Math.sin(bearing * DEG), y + dist * Math.sin(pitch * DEG), z + h * Math.cos(bearing * DEG));
    controls.target.copy(at);
    controls.update(); // clamps pitch to the map's limit and moves the tags
    st.redraw();
    return view();
  }

  return {
    /** Settles with the ready flag (main.ts): campus loaded, or failed. */
    ready: loaded.then(() => {}),
    idle: () => settled(st, cam),
    look,
    lookLatLon: (lat: number, lon: number, opts?: Partial<Omit<View, "x" | "z">>) => look(...latLonToWorld(lat, lon), opts),
    view,
    /** Open building `code`, and a floor by id ("MS/F02") or level (2, "02", "B1"). */
    async go(code: string, floor?: string | number) {
      const b = building(code);
      if (!b) return { error: `no building ${code}; loaded: ${[...campus.ids()].join(" ")}` };
      const f = floor === undefined ? undefined : findFloor(b.floors, String(floor)); // 2 finds "02", as ?floor
      if (floor !== undefined && !f) return { error: `no floor ${floor} in ${code}; levels: ${b.floors.map((f) => f.level).join(" ")}` };
      select(code);
      if (f) await showFloor(f.id);
      return { code, name: b.name, floor: f?.id ?? null, floors: b.floors.map((f) => ({ id: f.id, level: f.level })) };
    },
    rooms: (code: string) =>
      building(code)?.floors.flatMap((f) => f.rooms.map(([label, x, z]) => ({ label, floor: f.id, level: f.level, x: r1(x), z: r1(z) }))) ?? [],
    /** Counts over one whole frame (all passes), the quality in use and the GPU. */
    async stats() {
      const { info } = renderer, auto = info.autoReset; // the ?dev perf panel (perf.ts) keeps it off
      info.autoReset = false;
      info.reset();
      await st.rendered();
      info.autoReset = auto;
      const codes = [...campus.ids()];
      return {
        ready: document.documentElement.dataset.ready ?? null, quality: ui.get().quality, level: st.level(), gfx: ui.get().gfx, ...info.render, ...info.memory,
        programs: info.programs?.length ?? 0, buildings: codes.length, exteriors: codes.filter(exteriors.visible).length, gpu,
      };
    },
    y: (x: number, z: number) => st.y(x, z),
    /** The Explore session, null on the map: where the walker is, and near({floor, stand}) to put them on a spot (scripts/walk-bench.mjs). */
    explore: () => ui.get().explore,
    // no THREE here: named whole, all of it ships to every visitor (camera.position.constructor is Vector3)
    raw: { st, scene, camera, controls, campus, cam, exteriors, route, walker },
  };
}
