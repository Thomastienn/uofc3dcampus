// Links in the URL, in normal mode too (like ?quality): open a building, floor or place, set the camera, and for screenshots
// and test runs switch things off and hide the overlay.
//   ?b=MS&floor=2        select a building, then a floor by level or id
//   ?place=MS 211        search and pick the first hit, as a user would
//   #cam=x,z,dist,pitch,bearing   the view: ground target (world metres), its distance, the camera's height angle above it
//                        (degrees, 90 looks straight down) and the compass heading it looks along (0 north, 90 east);
//                        pitch and bearing may be left off. Applied after b and place, and again on each hash change.
//   ?off=trees,room,shells       switch off layers, label and model kinds (`labels`, `models`: all of them) for this load, unsaved
//   ?shot                hide the loading screen, the overlay and the ?dev log, leaving the map and its tags
import { Vector3, type PerspectiveCamera } from "three";
import type { MapControls } from "three/addons/controls/MapControls.js";
import type { CameraEvent } from "./camera.ts";
import { actions, isSpot, ui, type Layer } from "../ui/store.ts";
import { LABEL_KINDS, type Labels } from "../ui/labels.ts";
import { MODEL_KINDS, type Models } from "../ui/models.ts";

export interface CamView { x: number; z: number; dist: number; pitch: number; bearing: number }
/** The pitch of a look() (camera/topDown.ts offset): up 0.9, back 0.7. */
const PITCH = 52;
const RAD = Math.PI / 180;

/** #cam=x,z,dist[,pitch[,bearing]] from a location hash; null when missing or not numbers. */
export function readCam(hash: string): CamView | null {
  const v = new URLSearchParams(hash.replace(/^#/, "")).get("cam")?.split(",").map(Number) ?? [];
  if (v.length < 3 || v.length > 5 || !v.every(Number.isFinite) || v[2] <= 0) return null;
  const [x, z, dist, pitch = PITCH, bearing = 0] = v;
  return { x, z, dist, pitch, bearing };
}

/** The camera's offset from its target for view v (x east, z south). */
export function camOffset({ dist, pitch, bearing }: CamView): [number, number, number] {
  const h = dist * Math.cos(pitch * RAD);
  return [-h * Math.sin(bearing * RAD), dist * Math.sin(pitch * RAD), h * Math.cos(bearing * RAD)];
}

/** The view of a camera at pos looking at target, rounded for a link: the inverse of camOffset. */
export function viewOf(target: { x: number; z: number }, pos: { x: number; y: number; z: number }, groundY: number): CamView {
  const dx = pos.x - target.x, dy = pos.y - groundY, dz = pos.z - target.z;
  const dist = Math.hypot(dx, dy, dz), r = (n: number) => Math.round(n * 10) / 10;
  return { x: r(target.x), z: r(target.z), dist: r(dist), pitch: r(Math.asin(dy / dist) / RAD), bearing: r(((Math.atan2(-dx, dz) / RAD) + 360) % 360) };
}

export const camHash = (v: CamView) => `#cam=${[v.x, v.z, v.dist, v.pitch, v.bearing].join(",")}`;

/** ?off=a,b: the names in each group, a group's own name meaning all of it; unknown: names in none. */
export function readOff<G extends string>(search: string, groups: Record<G, string[]>) {
  const names = (new URLSearchParams(search).get("off") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const off = Object.fromEntries(Object.entries<string[]>(groups).map(([g, ks]) => [g, ks.filter((k) => names.includes(k) || names.includes(g))])) as Record<G, string[]>;
  const all = Object.entries<string[]>(groups).flatMap(([g, ks]) => [g, ...ks]);
  return { off, unknown: names.filter((n) => !all.includes(n)), valid: all };
}

/** ?floor=: a floor by id (MS/F02), the end of it (F02) or level (02, 2, B1), any case. */
export function findFloor<F extends { id: string; level: string }>(floors: F[], v: string): F | undefined {
  const same = (a: string) => a.toLowerCase() === v.toLowerCase() || (v.trim() !== "" && Number(a) === Number(v));
  return floors.find((f) => same(f.id) || same(f.id.split("/").pop()!) || same(f.level));
}

interface Deps {
  camera: PerspectiveCamera;
  controls: MapControls;
  /** Ground height at x, z. */
  y: (x: number, z: number) => number;
  /** cameraModes go(): a link cancels a flight under way. */
  go: (e: CameraEvent) => void;
  redraw: () => void;
  dev: boolean;
}

/** Sets ?shot and the #cam listeners now; apply() opens the rest once the buildings are in. */
export function viewLink({ camera, controls, y, go, redraw, dev }: Deps) {
  const q = new URLSearchParams(location.search);
  if (q.has("shot")) document.documentElement.classList.add("shot");

  function setCam() {
    const v = readCam(location.hash);
    if (!v) return false;
    go("input");
    controls.target.set(v.x, y(v.x, v.z), v.z);
    camera.position.copy(controls.target).add(new Vector3(...camOffset(v)));
    controls.update();
    redraw();
    return true;
  }
  addEventListener("hashchange", setCam);
  // ?dev: the view is kept in the hash, to copy it
  let t: ReturnType<typeof setTimeout> | undefined;
  if (dev) controls.addEventListener("end", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const c = controls.target;
      history.replaceState(null, "", camHash(viewOf(c, camera.position, y(c.x, c.z))));
    }, 300);
  });

  function switchOff() {
    const s = ui.get();
    const { off, unknown, valid } = readOff(location.search, { layers: Object.keys(s.layers), labels: Object.keys(LABEL_KINDS), models: Object.keys(MODEL_KINDS) });
    if (unknown.length) console.warn(`?off: unknown ${unknown.join(", ")}; valid: ${valid.join(", ")}`);
    for (const l of off.layers) actions.setLayer(l as Layer, false);
    const no = (ks: string[]) => Object.fromEntries(ks.map((k) => [k, false]));
    // main.ts does not save these while ?off is in the URL
    if (off.labels.length) actions.setLabels({ ...s.labels, ...no(off.labels) } as Labels);
    if (off.models.length) actions.setModels({ ...s.models, ...no(off.models) } as Models);
  }

  /** ?place: places come in after the buildings (places.json, the map), so look again for a while. */
  async function place(text: string) {
    for (let i = 0; i < 20; i++) {
      const hit = actions.search(text)[0];
      if (hit) return isSpot(hit) ? actions.pickRoom(hit) : actions.selectBuilding(hit.id);
      await new Promise((r) => setTimeout(r, 250));
    }
    console.warn(`?place: nothing found for "${text}"`);
  }

  return {
    /** Save Settings switches: not while ?off is in the URL, as ?quality (stage.ts). */
    keep: !q.has("off"),
    /** b, floor, place, then #cam over them; resolves once all are applied. */
    async apply() {
      if (q.has("off")) switchOff();
      const code = q.get("b")?.toUpperCase();
      if (code) {
        if (!ui.get().buildings.some((b) => b.id === code)) console.warn(`?b: no building ${code}`);
        else {
          actions.selectBuilding(code);
          const fl = q.get("floor");
          const f = fl && findFloor(ui.get().building?.floors ?? [], fl);
          if (f) actions.showFloor(f.id);
          else if (fl) console.warn(`?floor: ${code} has no floor ${fl}`);
        }
      }
      const p = q.get("place");
      if (p) await place(p);
      setCam();
    },
  };
}
