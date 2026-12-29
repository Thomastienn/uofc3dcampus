// Seams for life/ (time of day, seasons, wind, traffic...) into the stage, its materials and the map dressing, so each
// effect lives in its own file and the loaders only call surface() and dressed().
import * as THREE from "three";
import { ui } from "../ui/store.ts";
import { CLOCK_KEY, pinned, sceneDate, shownDate, winter, type Clock } from "./clock.ts";
import { cover, override, unplowed, type Weather } from "./weather.ts";

/** The date the light and the season show: the scene's clock as the Time of day, Season and Theme picks pin it; with Sky and seasons
 *  off a summer noon, which has no snow, bare trees or dark. */
export const lookDate = () => {
  const { clock, theme, graphics } = ui.get(), now = sceneDate(location.search);
  return graphics.sky ? shownDate(now, clock, theme) : pinned(now, { time: "noon", season: "summer" });
};
/** Calls on each change of those picks, of the Sky and seasons switch or of the weather. */
const clocks: (() => void)[] = [];
export const onClock = (f: () => void) => void clocks.push(f);
export const clockChanged = () => clocks.forEach((f) => f());

/** Map settings persist. Explore can preview the light without overwriting the map's choices. */
export function setClock(clock: Clock, remember = true) {
  ui.set({ clock });
  try {
    if (remember) localStorage.setItem(CLOCK_KEY, JSON.stringify(clock));
  } catch {} // A blocked store still allows previewing the light.
  clockChanged();
}

let weather: Weather | null = null, said = "";
const reports: (() => void)[] = [];
/** Calls as onClock does, and on every weather report, moved or not: what the chip says and how hard it falls. */
export const onWeather = (f: () => void) => (reports.push(f), onClock(f));
/** The weather now (start.ts polls it); onClock hears of it when it changes what is shown or how routes are priced. */
export function setWeather(w: Weather | null) {
  weather = w;
  // coarse, so a poll that moves nothing visible (a degree, a gust) does not rebuild what onClock rebuilds (leaf maps...)
  const say = JSON.stringify(w && [Math.round((cover(w) ?? -1) * 20), Math.round(unplowed(w) * 10), Math.round(w.feels / 2), w.falling, w.icy, w.lasting, Math.round(w.cloud * 20), Math.round(w.wind / 10)]);
  if (say !== said) (said = say, clockChanged());
  reports.forEach((f) => f());
}
/** The real weather while the scene shows today: null before it comes, offline, or on ?date= or a picked Season (the calendar
 *  then, as before); ?weather= holds on those too. */
export const saidWeather = () => weather?.forced || ui.get().clock.season === "auto" ? routeWeather() : null;
/** The same for what the map draws: null with Sky and seasons off. */
export const liveWeather = () => {
  const { graphics, clock: { weather: pick } } = ui.get(), real = saidWeather();
  if (!graphics.sky || pick === "auto") return graphics.sky ? real : null;
  const w = override(`?weather=${PICKED[pick]}`)!;
  // the snow on the ground and the wind stay the real ones, or the calendar's: a clear winter day keeps its snow
  return { ...w, wind: real?.wind ?? 15, lasting: real?.lasting ?? null, ...(pick !== "snow" && { depth: real?.depth ?? null }) };
};
/** The Weather picks as ?weather= has them. */
const PICKED = { clear: "", cloudy: "overcast", rain: "rain", snow: "snow" };
/** A summer rendering must not turn off cold or icy route costs. */
export const routeWeather = () => weather?.forced || !new URLSearchParams(location.search).has("date") ? weather : null;
/** How much snow lies on the ground shown, 0..1: the weather's, else the calendar's (clock.ts winter). */
export const snowCover = (d: Date) => {
  const w = liveWeather();
  return (w && cover(w)) ?? winter(d);
};
/** How far new snow hides the roads and paths, 0..1: none by the calendar. */
export const snowOnPaving = () => unplowed(liveWeather());
/** When this fall's first lasting snow came (unix ms, weather.ts), or null: the calendar's then (clock.ts leavesLie). */
export const lastingSnow = () => liveWeather()?.lasting ?? null;

/** Whether the view looks into rooms (a building opened, walk view inside one), for what must not fall indoors; main.ts sets
 *  it once the camera modes and the route walker exist. */
let inside = () => false;
export const indoors = () => inside();
export const setIndoors = (f: () => boolean) => void (inside = f);

/** Calls once the map and the building exteriors are all in (campus/loadSequence.ts); if they are, once the caller is done, as f may use what it declares below. */
const builts: (() => void)[] = [];
let allBuilt = false;
export const onBuilt = (f: () => void) => void (allBuilt ? queueMicrotask(f) : builts.push(f));
export const built = () => ((allBuilt = true), builts.splice(0).forEach((f) => f()));

type Compile = (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void;

/** Add f to m's shader edits after any it has (reflectSky, litGround...), never replacing them; key: f's name in the program cache key. */
export function patch(m: THREE.Material, key: string, f: Compile) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    prev.call(this, s, r);
    f(s, r);
  };
  m.customProgramCacheKey = () => prevKey.call(m) + key;
  m.needsUpdate = true;
}

/** Edits every lit surface gets (snow, cloud shadows, night windows...), in either order with the materials: an edit
 *  registered late reaches the materials already seen. Few materials (the glbs share theirs), so the list stays small. */
const surfaces: ((m: THREE.Material) => void)[] = [];
const seen: THREE.Material[] = [];
export const onSurface = (f: (m: THREE.Material) => void) => (surfaces.push(f), seen.forEach(f));
/** Give m the surface edits, once. Called where lit materials are made or loaded: glbs, map fills, the land, context blocks. */
export function surface<M extends THREE.Material>(m: M): M {
  if (seen.includes(m)) return m;
  seen.push(m);
  for (const f of surfaces) f(m);
  return m;
}

/** The map dressing's instanced copies (props, vehicles, trains) by model url, and the trees' and parked cars' BatchedMeshes as /models/_trees/batch.glb and /models/_vehicles/batch.glb: on load and again after a quality tier swap.
 *  A late caller hears of the copies on the map now, as onBuilt: the effects start late when the page starts on the bare map (start.ts). */
type Dressed = (url: string, ims: (THREE.InstancedMesh | THREE.BatchedMesh)[]) => void;
const dressings: Dressed[] = [];
const latest = new Map<string, Parameters<Dressed>[1]>();
export const onDressed = (f: Dressed) => (dressings.push(f), latest.size && queueMicrotask(() => latest.forEach((ims, url) => f(url, ims))));
export const dressed: Dressed = (url, ims) => (latest.set(url, ims), dressings.forEach((f) => f(url, ims)));

/** Parked cars out on the roads (life/movers/cars/traffic.ts): the map's lots draw that many fewer, so traffic adds no copies. */
const drivers: ((n: number) => void)[] = [];
export const onDriving = (f: (n: number) => void) => void drivers.push(f);
export const driving = (n: number) => drivers.forEach((f) => f(n));
