// Graphics: a preset (Very low, Low, Medium, High, Auto) or Custom, and the settings it stands for (Graphics); ?quality= in the URL
// wins and is not saved. Each level up from Very low, the default and the map alone (no textures, trees, cars or sky effects), adds one
// kind of thing: Low real buildings on the drawn map, and holds still (no frames but on a change); Medium the aerial ground, finer
// models and motion, at 30 frames a second; High the lighting, the finest models and all trees and cars. Auto stays at Very low on phones; on the rest it
// starts at High (or the level it settled on last time) and steps down while frames run slow, timed only while the
// camera moves once loading is done. It never steps up: each step loads models, in the background (only a picked setting shows
// the switching screen). Changing any one setting makes it Custom, unless the result matches a preset. Ultra is High with the map drawn as a photo city (ultra/city.ts);
// picked by hand only, never by Auto.
import type { ModelKind } from "./ui/settings/models.ts";

export type Quality = "auto" | "custom" | "ultra" | Level;
export type Level = "high" | "medium" | "low" | "verylow";
/** Lowest first. */
const ORDER: Level[] = ["verylow", "low", "medium", "high"];

/** The Graphics settings. resolution: pixel ratio cap; smooth: MSAA (fixed when the WebGL context is made, so a change shows after
 *  a reload); detail: the model tier loaded (tierUrl); lighting: high's lit ground, ambient occlusion, idle supersampling, sky tint
 *  and sharper sun shadows, and inside a building floors that shine; satellite: aerial ground (sharp: finer, and on roofs too); trees, cars: the share of map trees and parked
 *  cars drawn (scenery no one navigates by; map/ground/dressing.ts thins them); motion: the scene moves (wind, water, traffic: else
 *  it holds still and renders only on a change), at most fps times a second; sky: time of day, night, seasons, clouds and weather (life/hooks.ts lookDate: a summer noon without);
 *  textures: brick, glass and roofs, and the finishes inside a building; shadows: the sun's; scenery: the BARE models;
 *  ultra: the map, buildings, trees and parked cars as the photo city (ultra/city.ts), which has its own satellite and lighting. */
export interface Graphics {
  resolution: number; smooth: boolean; detail: Exclude<Level, "verylow">; lighting: boolean; satellite: Sat;
  trees: number; cars: number; motion: boolean; fps: number; sky: boolean; textures: boolean; shadows: boolean; scenery: boolean; ultra: boolean;
}
export type Sat = "off" | "standard" | "sharp";
export const PRESETS: Record<Level, Graphics> = {
  high: { resolution: 2, smooth: true, detail: "high", lighting: true, satellite: "sharp", trees: 1, cars: 1, motion: true, fps: 120, sky: true, textures: true, shadows: true, scenery: true, ultra: false },
  // phones are fill-bound: dpr 1.5 without MSAA rendered faster than with it
  medium: { resolution: 1.5, smooth: false, detail: "medium", lighting: false, satellite: "standard", trees: 0.6, cars: 0.5, motion: true, fps: 30, sky: true, textures: true, shadows: true, scenery: true, ultra: false },
  low: { resolution: 1, smooth: false, detail: "low", lighting: false, satellite: "off", trees: 0.35, cars: 0.25, motion: false, fps: 30, sky: true, textures: true, shadows: true, scenery: true, ultra: false },
  verylow: { resolution: 1, smooth: false, detail: "low", lighting: false, satellite: "off", trees: 0, cars: 0, motion: false, fps: 120, sky: false, textures: false, shadows: true, scenery: false, ultra: false },
};
/** Not a Level: it loads High's models, and Auto never goes there. */
const ULTRA: Graphics = { ...PRESETS.high, ultra: true };
/** The preset g matches, else null (Custom). */
export const presetOf = (g: Graphics): Level | "ultra" | null => {
  const is = (p: Graphics) => (Object.keys(g) as (keyof Graphics)[]).every((k) => p[k] === g[k]);
  return is(ULTRA) ? "ultra" : (ORDER.find((l) => is(PRESETS[l])) ?? null);
};
/** Model kinds Scenery off (Very low) hides whatever their Settings switch says (the switches come back as set on leaving it): the ones no one navigates by. */
export const BARE: ModelKind[] = ["surroundings", "trees", "cars", "traffic", "trains", "birds", "animals", "furniture", "signals", "indoor"];
/** Every building is all white: one small file has them (campus/exteriors/plain.ts), and no model is fetched. */
export const plainCity = (g: Graphics) => !g.textures && !g.lighting && g.satellite === "off" && g.detail === "low";
/** What Very low draws: flat ground, white buildings and names. It has none of life/'s effects, no baked sky and no photo city, so a
 *  page that starts here fetches and makes none of them (stage.ts needs). */
export const bareMap = (g: Graphics) => plainCity(g) && !g.scenery && !g.sky;

/** Saved Custom settings: high's, overlaid with the saved fields of the right type (so a field added later reads high's). Scenery once
 *  stood for sky and textures too: a save without them has them as it has Scenery. */
export const GRAPHICS_KEY = "quality.custom";
export function readGraphics(saved: string | null): Graphics {
  let got: Record<string, unknown> = {};
  try {
    got = JSON.parse(saved ?? "{}") ?? {};
  } catch {} // junk: high's
  got = { sky: got.scenery, textures: got.scenery, ...got };
  const g = { ...PRESETS.high };
  for (const k of Object.keys(g) as (keyof Graphics)[]) if (typeof got[k] === typeof g[k]) Object.assign(g, { [k]: got[k] });
  return g;
}

export const QUALITY_KEY = "quality";
const isQuality = (q: string | null): q is Quality => q === "auto" || q === "custom" || q === "ultra" || ORDER.includes(q as Level);

/** ?quality= in the URL, else the saved setting, else very low, so a first visit is smooth and about finding places. */
export const readQuality = (search: string, saved: string | null): Quality => {
  const q = new URLSearchParams(search).get("quality");
  return isQuality(q) ? q : isQuality(saved) ? saved : "verylow";
};

/** ?phone=1 or ?phone=0 forces the phone (coarse pointer) path on or off; null: as the device says. */
export const readPhone = (search: string): boolean | null => ({ "1": true, "0": false })[new URLSearchParams(search).get("phone") ?? ""] ?? null;

/** The preset a setting starts at: auto at very low on phones, on the rest where it settled last time (learned), else high; ultra
 *  builds on high; custom has none (null). */
export const startLevel = (q: Quality, phone: boolean, learned?: Level): Level | null =>
  q === "custom" ? null : q === "ultra" ? "high" : q === "auto" ? (phone ? "verylow" : (learned ?? "high")) : q;
/** The settings q stands for; l: its startLevel, saved: the custom ones. */
export const graphicsOf = (q: Quality, l: Level | null, saved: string | null): Graphics =>
  q === "ultra" ? ULTRA : l ? PRESETS[l] : readGraphics(saved);
export const lower = (l: Level): Level => ORDER[Math.max(0, ORDER.indexOf(l) - 1)];

/** Where auto settled on this device (older saves add ",<cap>" after it, ignored). */
export const AUTO_KEY = "quality.auto";
export function readAuto(saved: string | null): Level | undefined {
  const l = (saved ?? "").split(",")[0] as Level;
  return ORDER.includes(l) ? l : undefined;
}

/** The .glb to load at level l: `<name>_md.glb` (medium) or `<name>_lo.glb` (low, very low) when `tiers` lists it, else the high one, url. */
export function tierUrl(url: string, l: Level, tiers: ReadonlySet<string>) {
  const t = url.replace(/\.glb$/, l === "medium" ? "_md.glb" : "_lo.glb");
  return l !== "high" && tiers.has(t) ? t : url;
}

/** ms between frames that only the scene's own motion asks for (wind, water, traffic), a little under a frame at fps, as a screen's come
 *  early at times: at 120 a 120 Hz screen runs at full speed and a 240 Hz one is capped; camera moves still draw every frame. */
export const ambientMs = (fps: number) => 1000 / fps - 1.33;

/** Median frame time over this many frames rendered back to back (the camera moving). */
const FRAMES = 60;
/** ms: a median above this (under 40 fps) counts toward stepping auto down a level. */
export const SLOW = 25;
/** Slow medians in a row (60 camera-moving frames each) that step auto down. */
const DOWN = 2;

/** Auto's steps for medians of frames at level l: the level below after DOWN slow medians in a row, else null to stay. */
export function autoPilot() {
  let slow = 0;
  return (median: number, l: Level): Level | null => {
    slow = median > SLOW ? slow + 1 : 0;
    return slow >= DOWN && l !== "verylow" ? ((slow = 0), lower(l)) : null;
  };
}

/** Collects frame times; every FRAMES of them it returns their median and starts again, else null. */
export function frameSampler() {
  let ms: number[] = [];
  return (dt: number) => {
    ms.push(dt);
    if (ms.length < FRAMES) return null;
    const median = ms.sort((a, b) => a - b)[FRAMES >> 1];
    ms = [];
    return median;
  };
}
